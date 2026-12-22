import { FileSystemAdapter, Platform, Plugin, TFolder, WorkspaceLeaf } from 'obsidian';
import * as path from 'path';
import { ConfigManager } from './config/configManager';
import { renderVaultTerminalCodeBlock } from './terminal/codeBlockRenderer';
import { TERMINAL_VIEW_TYPE, TerminalView } from './terminal/terminal';
import { VaultTerminalSettingTab } from './ui/settingsTab';
import { ensureFontsLoaded } from './utils/fonts';
import {
  createLeafInTabGroup,
  openPluginSettingsTab,
  SerializedWorkspaceItem,
  serializeWorkspaceItem,
} from './utils/obsidianInternals';

export default class VaultTerminalPlugin extends Plugin {
  private configManager!: ConfigManager;
  private settingTab!: VaultTerminalSettingTab;
  private terminalLeafHistory: string[] = [];
  private static readonly DEFAULT_OPEN_BEHAVIOR = {
    location: 'split-down',
    pinned: true,
  } as const;

  async onload(): Promise<void> {
    if (Platform.isMobileApp) {
      console.warn('Vault Terminal is desktop-only and will not load on mobile.');
      return;
    }

    const pluginDir = this.getPluginDir();

    this.configManager = new ConfigManager(this.app, this);
    await this.configManager.load();
    const initTermOpts = this.configManager.get().terminalOptions;
    void ensureFontsLoaded(pluginDir, [initTermOpts?.fontFamily, initTermOpts?.fallbackFontFamily]);

    this.registerView(
      TERMINAL_VIEW_TYPE,
      (leaf) =>
        new TerminalView(leaf, pluginDir, this.configManager, () => this.openRuntimeSettings()),
    );

    this.addRibbonIcon('square-terminal', 'Vault Terminal', () => this.activateView());

    this.addCommand({
      id: 'open-vault-terminal',
      name: 'Open terminal',
      callback: () => this.activateView(),
    });

    this.addCommand({
      id: 'insert-note-path',
      name: 'Insert current note path to terminal',
      callback: () => this.getActiveView()?.insertCurrentNotePath(),
    });

    this.addCommand({
      id: 'send-selection-to-terminal',
      name: 'Send selected text to terminal',
      callback: () => this.getActiveView()?.sendSelectionToTerminal(),
    });

    this.addCommand({
      id: 'send-note-to-terminal',
      name: 'Send current note content to terminal',
      callback: () => {
        void this.getActiveView()?.sendNoteContentToTerminal();
      },
    });

    this.addCommand({
      id: 'capture-terminal-to-note',
      name: 'Capture terminal output to note',
      callback: () => {
        void this.getActiveView()?.captureOutputToNote();
      },
    });

    this.addCommand({
      id: 'clear-vault-terminal',
      name: 'Clear terminal',
      callback: () => this.getActiveView()?.clearTerminal(),
    });

    this.registerEvent(
      this.app.workspace.on('file-menu', (menu, file) => {
        const view = this.getActiveView();
        if (view) {
          menu.addItem((item) =>
            item
              .setTitle('Insert path to terminal')
              .setIcon('file-symlink')
              .onClick(() => view.insertPath(file.path)),
          );
        }
        if (file instanceof TFolder) {
          menu.addItem((item) =>
            item
              .setTitle('Open terminal here')
              .setIcon('square-terminal')
              .onClick(() => {
                void this.activateView(path.join(this.configManager.getVaultRoot(), file.path));
              }),
          );
        }
      }),
    );

    this.registerEvent(
      this.app.workspace.on('editor-menu', (menu, editor) => {
        const selection = editor.getSelection();
        const view = this.getActiveView();
        if (selection && view) {
          menu.addItem((item) =>
            item
              .setTitle('Send selection to terminal')
              .setIcon('quote')
              .onClick(() => view.sendToTerminal(selection, { paste: true })),
          );
        }
      }),
    );

    this.settingTab = new VaultTerminalSettingTab(this.app, this, this.configManager);
    this.addSettingTab(this.settingTab);

    this.registerMarkdownCodeBlockProcessor('vault-terminal', (source, el, ctx) => {
      renderVaultTerminalCodeBlock(source, el, ctx, this.configManager);
    });
  }

  onunload(): void {}

  private getActiveView(): TerminalView | null {
    const active = this.app.workspace.getActiveViewOfType(TerminalView);
    if (active) return active;

    const lastLeaf = this.getLastTerminalLeaf();
    if (lastLeaf?.view instanceof TerminalView) {
      return lastLeaf.view;
    }

    const leaves = this.app.workspace.getLeavesOfType(TERMINAL_VIEW_TYPE);
    return leaves.length > 0 && leaves[0].view instanceof TerminalView ? leaves[0].view : null;
  }

  getPluginDirectory(): string {
    return this.getPluginDir();
  }

  openRuntimeSettings(): void {
    openPluginSettingsTab(this.app, this.manifest.id);
    this.settingTab.openRuntimeTab();
  }

  private async activateView(cwd?: string): Promise<void> {
    const leaf = await this.createLeafForOpenBehavior();
    await leaf.setViewState({
      type: TERMINAL_VIEW_TYPE,
      active: true,
      state: cwd ? { cwd } : undefined,
    });
    leaf.setPinned(this.configManager.get().openBehavior?.pinned ?? true);
    this.rememberTerminalLeaf(leaf);
    void this.app.workspace.revealLeaf(leaf);
  }

  private async createLeafForOpenBehavior(): Promise<WorkspaceLeaf> {
    const openBehavior = {
      ...VaultTerminalPlugin.DEFAULT_OPEN_BEHAVIOR,
      ...this.configManager.get().openBehavior,
    };

    if (openBehavior.location === 'tab') {
      return this.app.workspace.getLeaf('tab');
    }

    const lastTerminalLeaf = this.getLastTerminalLeaf();
    if (lastTerminalLeaf) {
      return createLeafInTabGroup(this.app, lastTerminalLeaf.parent);
    }

    const activeLeaf = this.getMostRecentRootLeaf();
    if (!activeLeaf) {
      return this.app.workspace.getLeaf('tab');
    }

    const adjacentLeaf = this.findAdjacentLeaf(activeLeaf, openBehavior.location);
    if (adjacentLeaf) {
      return createLeafInTabGroup(this.app, adjacentLeaf.parent);
    }

    if (openBehavior.location === 'split-right') {
      return this.app.workspace.createLeafBySplit(activeLeaf, 'vertical', false);
    }

    if (openBehavior.location === 'split-left') {
      return this.app.workspace.createLeafBySplit(activeLeaf, 'vertical', true);
    }

    if (openBehavior.location === 'split-up') {
      return this.app.workspace.createLeafBySplit(activeLeaf, 'horizontal', true);
    }

    return this.app.workspace.createLeafBySplit(activeLeaf, 'horizontal', false);
  }

  private getMostRecentRootLeaf(): WorkspaceLeaf | null {
    return this.app.workspace.getMostRecentLeaf(this.app.workspace.rootSplit);
  }

  /** Last terminal in the window the user is working in (a terminal parked in a popout must not attract new ones). */
  private getLastTerminalLeaf(): WorkspaceLeaf | null {
    const inCurrentWindow = (leaf: WorkspaceLeaf | null): leaf is WorkspaceLeaf =>
      leaf?.getViewState().type === TERMINAL_VIEW_TYPE
      && leaf.view.containerEl.ownerDocument === activeDocument;

    this.terminalLeafHistory = this.terminalLeafHistory.filter((id) => {
      const leaf = this.app.workspace.getLeafById(id);
      return leaf?.getViewState().type === TERMINAL_VIEW_TYPE;
    });

    for (const id of this.terminalLeafHistory) {
      const leaf = this.app.workspace.getLeafById(id);
      if (inCurrentWindow(leaf)) {
        return leaf;
      }
    }

    const existingLeaf = this.app.workspace.getLeavesOfType(TERMINAL_VIEW_TYPE).find(inCurrentWindow) ?? null;
    if (existingLeaf) {
      this.rememberTerminalLeaf(existingLeaf);
    }

    return existingLeaf;
  }

  private getLeafId(leaf: WorkspaceLeaf): string | null {
    return (leaf as WorkspaceLeaf & { id?: string }).id ?? null;
  }

  private rememberTerminalLeaf(leaf: WorkspaceLeaf): void {
    const id = this.getLeafId(leaf);
    if (!id) return;
    this.terminalLeafHistory = [id, ...this.terminalLeafHistory.filter((existingId) => existingId !== id)];
  }

  private findAdjacentLeaf(
    activeLeaf: WorkspaceLeaf,
    location: 'split-right' | 'split-left' | 'split-down' | 'split-up',
  ): WorkspaceLeaf | null {
    const tabs = activeLeaf.parent as unknown as { parent?: unknown } | null;
    const tabsNode = serializeWorkspaceItem(tabs);
    const parentSplitNode = serializeWorkspaceItem(tabs?.parent);

    if (!tabsNode?.id || !parentSplitNode?.children || !parentSplitNode.direction) {
      return null;
    }

    const isVerticalMove = location === 'split-right' || location === 'split-left';
    if (
      (isVerticalMove && parentSplitNode.direction !== 'vertical')
      || (!isVerticalMove && parentSplitNode.direction !== 'horizontal')
    ) {
      return null;
    }

    const tabsIndex = parentSplitNode.children.findIndex((child) => child.id === tabsNode.id);
    if (tabsIndex === -1) {
      return null;
    }

    const siblingIndex = location === 'split-left' || location === 'split-up' ? tabsIndex - 1 : tabsIndex + 1;
    const sibling = parentSplitNode.children[siblingIndex];
    if (!sibling) {
      return null;
    }

    const targetLeafId = this.findPreferredLeafId(sibling);
    if (!targetLeafId) {
      return null;
    }

    return this.app.workspace.getLeafById(targetLeafId);
  }

  private findPreferredLeafId(node: SerializedWorkspaceItem): string | null {
    if (node.type === 'leaf') {
      return node.id;
    }

    if (!node.children || node.children.length === 0) {
      return null;
    }

    if (node.type === 'tabs') {
      const currentIndex = node.currentTab ?? 0;
      const currentChild = node.children[currentIndex] ?? node.children[0];
      return currentChild ? this.findPreferredLeafId(currentChild) : null;
    }

    for (const child of node.children) {
      const leafId = this.findPreferredLeafId(child);
      if (leafId) return leafId;
    }

    return null;
  }

  private getPluginDir(): string {
    const { adapter } = this.app.vault;
    if (adapter instanceof FileSystemAdapter) {
      return path.join(adapter.getBasePath(), this.app.vault.configDir, 'plugins', this.manifest.id);
    }
    return this.manifest.dir ?? '';
  }
}
