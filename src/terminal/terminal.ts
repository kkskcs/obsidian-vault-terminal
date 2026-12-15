import { FitAddon } from '@xterm/addon-fit';
import { Unicode11Addon } from '@xterm/addon-unicode11';
import { WebLinksAddon } from '@xterm/addon-web-links';
import { WebglAddon } from '@xterm/addon-webgl';
import { Terminal } from '@xterm/xterm';
import { ItemView, Notice, Scope, WorkspaceLeaf, getLanguage } from 'obsidian';
import { ActionRegistry } from '../actions/actionRegistry';
import { ConfigManager, flattenEnvVars } from '../config/configManager';
import { DEFAULT_PROFILE_NAME } from '../config/themeConstants';
import { checkRuntimeStatus } from '../terminal/pythonRuntime';
import { RuntimeRequiredDialog } from '../ui/dialog';
import { SystemButtonCallbacks, Toolbar, ToolbarRenderItem } from '../ui/toolbar';
import {
  getEnabledInternalPlugin,
  getFilePathFromDrop,
  openExternalUrl,
} from '../utils/obsidianInternals';
import {
  ensureFontLoaded,
  formatTerminalFontFamily,
  resolveObsidianMonospaceFont,
} from '../utils/fonts';
import { registerLinkProvider } from './links';
import { PtyManager } from './pty';
import { parseObsidianUriFilePath, shellEscape } from './shellEscape';

export const TERMINAL_VIEW_TYPE = 'vault-terminal';

export class TerminalView extends ItemView {
  private terminal: Terminal | null = null;
  private fitAddon: FitAddon | null = null;
  private webglAddon: WebglAddon | null = null;
  private ptyManager: PtyManager;
  private toolbar: Toolbar | null = null;
  private terminalScope: Scope;
  private scopeActive = false;
  private resizeObserver: ResizeObserver | null = null;
  private resizeTimer: ReturnType<typeof setTimeout> | null = null;
  private configManager: ConfigManager;
  private actionRegistry: ActionRegistry;

  constructor(
    leaf: WorkspaceLeaf,
    private readonly pluginDir: string,
    configManager: ConfigManager,
    actionRegistry: ActionRegistry,
    private readonly openRuntimeSettings: () => void,
  ) {
    super(leaf);
    this.ptyManager = new PtyManager();
    this.terminalScope = new Scope();
    this.configManager = configManager;
    this.actionRegistry = actionRegistry;
  }

  getViewType(): string {
    return TERMINAL_VIEW_TYPE;
  }

  getDisplayText(): string {
    return 'Vault Terminal';
  }

  getIcon(): string {
    return 'terminal';
  }

  async onOpen(): Promise<void> {
    await this.configManager.load();

    const config = this.configManager.get();
    const machineRuntime = this.configManager.getMachineRuntime();
    const runtimeStatus = await checkRuntimeStatus(this.pluginDir, {
      pythonPath: machineRuntime.pythonPath,
    });
    if (!runtimeStatus.available) {
      this.showRuntimeRequiredDialog();
      this.leaf.detach();
      return;
    }

    const container = this.contentEl;
    container.empty();
    container.addClass('vault-terminal-container');

    const toolbarEl = container.createDiv({ cls: 'vault-terminal-toolbar' });
    const callbacks: SystemButtonCallbacks = {
      onEnvClick: () => this.showEnvPopup(),
      onHistoryClick: () => this.showHistoryPopup(),
      onProfileClick: () => this.showProfilePopup(),
      onFullscreenClick: () => this.toggleFullscreen(),
      onNewWindowClick: () => this.openNewWindow(),
      onNoteToTerminal: () => this.sendNoteToTerminal(),
      onTerminalToNote: () => this.addTerminalOutputToNote(),
    };
    this.toolbar = new Toolbar(toolbarEl, this.app, callbacks);
    this.syncToolbarButtons();

    const xtermEl = container.createDiv({ cls: 'vault-terminal-xterm' });

    this.fitAddon = new FitAddon();
    const unicode11 = new Unicode11Addon();
    const opts = this.configManager.get().terminalOptions ?? {};
    await ensureFontLoaded(this.pluginDir, opts.fontFamily);
    const initConfig = this.configManager.get();
    const profileName = initConfig.defaultProfile ?? DEFAULT_PROFILE_NAME;
    const profile = initConfig.profiles?.[profileName];
    const obsidianBg = getComputedStyle(document.body).getPropertyValue('--background-primary').trim();
    const resolvedBg = profile?.matchObsidianBackground
      ? (obsidianBg || '#1e1e1e')
      : (profile?.theme?.background ?? '#1e1e1e');
    this.terminal = new Terminal({
      allowProposedApi: true,
      fontFamily: this.resolvedFontFamily(),
      fontSize: this.resolvedFontSize(),
      lineHeight: this.resolvedLineHeight(),
      cursorStyle: opts.cursorStyle || 'block',
      scrollback: opts.scrollback || 1000,
      theme: { ...profile?.theme, background: resolvedBg },
    });
    this.terminal.loadAddon(this.fitAddon);
    this.terminal.loadAddon(unicode11);
    this.terminal.loadAddon(
      new WebLinksAddon((_e, uri) => {
        const webviewer = getEnabledInternalPlugin(this.app, 'webviewer');
        if (webviewer) {
          this.app.workspace
            .getLeaf('tab')
            .setViewState({ type: 'webviewer', active: true, state: { url: uri, navigate: true } });
        } else {
          openExternalUrl(uri);
        }
      }),
    );
    this.terminal.unicode.activeVersion = '11';
    this.terminal.open(xtermEl);
    xtermEl.style.background = resolvedBg;
    try {
      this.webglAddon = new WebglAddon();
      this.webglAddon.onContextLoss(() => {
        this.webglAddon?.dispose();
        this.webglAddon = null;
      });
      this.terminal.loadAddon(this.webglAddon);
    } catch (error) {
      console.warn('Vault Terminal: WebGL addon unavailable, falling back to default renderer.', error);
      this.webglAddon = null;
    }
    this.fitAndResizePty();

    registerLinkProvider(this.terminal, this.app, this.configManager);

    const unsubscribe = this.configManager.onChanged(() => {
      void (async () => {
        this.syncToolbarButtons();
        if (!this.terminal) return;
        const o = this.configManager.get().terminalOptions ?? {};
        await ensureFontLoaded(this.pluginDir, o.fontFamily);
        const p = this.configManager.get().profiles?.[this.configManager.get().defaultProfile ?? DEFAULT_PROFILE_NAME];
        this.terminal.options.fontFamily = this.resolvedFontFamily();
        this.terminal.options.fontSize = this.resolvedFontSize();
        this.terminal.options.lineHeight = this.resolvedLineHeight();
        this.terminal.options.cursorStyle = o.cursorStyle || 'block';
        this.terminal.options.scrollback = o.scrollback || 1000;
        if (p) {
          const bg = p.matchObsidianBackground
            ? (getComputedStyle(document.body).getPropertyValue('--background-primary').trim() || '#1e1e1e')
            : (p.theme.background ?? '#1e1e1e');
          this.terminal.options.theme = { ...p.theme, background: bg };
          xtermEl.style.background = bg;
        }
        this.webglAddon?.clearTextureAtlas?.();
        this.terminal.clearTextureAtlas?.();
        this.scheduleFitAndResizePty();
      })();
    });
    this.register(unsubscribe);

    if (this.terminal.textarea) {
      this.terminal.textarea.addEventListener('focus', () => {
        if (!this.scopeActive) {
          this.app.keymap.pushScope(this.terminalScope);
          this.scopeActive = true;
        }
      });
      this.terminal.textarea.addEventListener('blur', () => {
        if (this.scopeActive) {
          this.app.keymap.popScope(this.terminalScope);
          this.scopeActive = false;
        }
      });
    }

    const vaultRoot = this.configManager.getVaultRoot();
    let pty;
    try {
      pty = await this.ptyManager.spawn({
        vaultRoot,
        pluginDir: this.pluginDir,
        env: flattenEnvVars(config.env),
        locale: config.locale,
        appLocale: getLanguage(),
        pythonPath: runtimeStatus.pythonPath ?? machineRuntime.pythonPath,
        shell: this.configManager.getShell(),
        cols: this.terminal.cols,
        rows: this.terminal.rows,
      });
    } catch (error) {
      console.error('Failed to start Vault Terminal PTY', error);
      new Notice('Vault Terminal: Failed to start terminal session.');
      return;
    }

    let receivedData = false;
    pty.onData((data) => { receivedData = true; this.terminal?.write(data); });
    pty.onExit(() => {
      if (!receivedData) {
        new Notice('Vault Terminal: Terminal session ended unexpectedly.');
      }
      this.leaf.detach();
    });
    this.terminal.onData((data) => this.ptyManager.write(data));

    const onDocDragOver = (e: DragEvent) => {
      if (xtermEl.contains(e.target as Node)) e.preventDefault();
    };
    const onDocDrop = (e: DragEvent) => {
      if (!xtermEl.contains(e.target as Node)) return;
      e.preventDefault();
      e.stopPropagation();
      const dt = e.dataTransfer;
      if (!dt) return;

      const activeShell = this.configManager.getShell();

      // Obsidian 파일탐색기 드래그: text/uri-list (obsidian:// 스킴)
      const uriList = dt.getData('text/uri-list');
      if (uriList) {
        const vaultRoot = this.configManager.getVaultRoot();
        const paths = uriList
          .split(/\r?\n/)
          .map((u) => parseObsidianUriFilePath(u, vaultRoot))
          .filter((p): p is string => Boolean(p))
          .map((p) => shellEscape(p, { shell: activeShell }))
          .join(' ');
        if (paths) {
          this.terminal?.paste(paths);
          return;
        }
      }

      // OS 파일시스템 드래그
      const files = Array.from(dt.files);
      if (files.length === 0) return;
      const paths = files
        .map((f) => getFilePathFromDrop(f))
        .filter(Boolean)
        .map((p) => shellEscape(p.normalize('NFC'), { shell: activeShell }))
        .join(' ');
      if (paths) this.terminal?.paste(paths);
      this.terminal?.focus();
    };
    document.addEventListener('dragover', onDocDragOver, true);
    document.addEventListener('drop', onDocDrop, true);
    this.register(() => {
      document.removeEventListener('dragover', onDocDragOver, true);
      document.removeEventListener('drop', onDocDrop, true);
    });

    this.resizeObserver = new ResizeObserver(() => {
      this.scheduleFitAndResizePty();
    });
    this.resizeObserver.observe(xtermEl);
  }

  async onClose(): Promise<void> {
    if (this.scopeActive) {
      this.app.keymap.popScope(this.terminalScope);
      this.scopeActive = false;
    }
    if (this.resizeTimer) clearTimeout(this.resizeTimer);
    this.resizeObserver?.disconnect();
    this.ptyManager.kill();
    this.terminal?.dispose();
  }

  private syncToolbarButtons(): void {
    if (!this.toolbar) return;
    const items: ToolbarRenderItem[] = [];
    for (const entry of this.configManager.getToolbarItems()) {
      if (entry.type === 'divider') {
        items.push({ type: 'divider' });
      } else if (entry.type === 'spacer') {
        items.push({ type: 'spacer', units: entry.units ?? 1 });
      } else {
        const action = this.configManager.getActionById(entry.actionId);
        if (!action) continue;
        items.push({
          type: 'action',
          id: action.id,
          label: action.label,
          icon: action.icon ?? 'terminal',
          variant: action.variant,
          onClick: () => {
            void this.actionRegistry.execute(
              action,
              (text, opts) => this.sendToTerminal(text, opts),
            );
          },
        });
      }
    }
    this.toolbar.setItems(items);
  }

  sendToTerminal(text: string, _options?: { echo?: boolean }): void {
    this.ptyManager.write(text);
    this.terminal?.focus();
  }

  private showRuntimeRequiredDialog(): void {
    new RuntimeRequiredDialog(this.app, this.openRuntimeSettings).open();
  }

  private scheduleFitAndResizePty(): void {
    if (this.resizeTimer) clearTimeout(this.resizeTimer);
    this.resizeTimer = setTimeout(() => {
      requestAnimationFrame(() => this.fitAndResizePty());
    }, 50);
  }

  private fitAndResizePty(): void {
    if (!this.terminal || !this.fitAddon) return;

    this.fitAddon.fit();
    this.ptyManager.resize(this.terminal.cols, this.terminal.rows);
    this.terminal.refresh(0, this.terminal.rows - 1);
  }

  private resolvedFontFamily(): string {
    const cfg = this.configManager.get();
    return formatTerminalFontFamily(cfg.terminalOptions?.fontFamily, resolveObsidianMonospaceFont()) ?? 'monospace';
  }

  private resolvedFontSize(): number {
    const raw = this.configManager.get().terminalOptions?.fontSize;
    if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 6 && raw <= 72) {
      return raw;
    }
    return 12;
  }

  private resolvedLineHeight(): number {
    const raw = this.configManager.get().terminalOptions?.lineHeight;
    if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 1.0 && raw <= 3.0) {
      return raw;
    }
    return 1.0;
  }

  private showEnvPopup(): void {}
  private showHistoryPopup(): void {}
  private showProfilePopup(): void {}
  private toggleFullscreen(): void {}
  private openNewWindow(): void {}
  private sendNoteToTerminal(): void {}
  private addTerminalOutputToNote(): void {}
}
