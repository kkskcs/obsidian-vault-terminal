import { FitAddon } from '@xterm/addon-fit';
import { SearchAddon } from '@xterm/addon-search';
import { Unicode11Addon } from '@xterm/addon-unicode11';
import { WebLinksAddon } from '@xterm/addon-web-links';
import { WebglAddon } from '@xterm/addon-webgl';
import { Terminal } from '@xterm/xterm';
import { ItemView, MarkdownView, Menu, Notice, Platform, Scope, setIcon, TFile, ViewStateResult, WorkspaceLeaf, getLanguage } from 'obsidian';
import * as path from 'path';
import { ConfigManager, flattenEnvVars, PREDEFINED_PROFILES } from '../config/configManager';
import {
  DEFAULT_FONT_SIZE,
  DEFAULT_LINE_HEIGHT,
  DEFAULT_PROFILE_NAME,
  DEFAULT_SCROLLBACK,
  MAX_SCROLLBACK,
} from '../config/themeConstants';
import { checkRuntimeStatus } from '../terminal/pythonRuntime';
import { RuntimeRequiredDialog } from '../ui/dialog';
import {
  AddToNoteLinesModal,
  EnvPopupModal,
  ProfilePopupModal,
} from '../ui/terminalModals';
import {
  getEnabledInternalPlugin,
  getFilePathFromDrop,
  getLeafTabHeaderEl,
  openExternalUrl,
  updateLeafHeader,
} from '../utils/obsidianInternals';
import {
  ensureFontsLoaded,
  formatTerminalFontFamily,
  resolveObsidianMonospaceFont,
} from '../utils/fonts';
import { registerLinkProvider } from './links';
import { PtyManager } from './pty';
import { detectShellCommand } from './pythonCandidates';
import { serializeRecentTerminalLines, serializeTerminalSelection } from './serializeSelection';
import { parseObsidianUriFilePath, shellEscape } from './shellEscape';
import { resolveObsidianLinkColorRgb, WikilinkStreamHighlighter } from './wikilinkHighlighter';

export const TERMINAL_VIEW_TYPE = 'vault-terminal';

function formatTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export class TerminalView extends ItemView {
  private terminal: Terminal | null = null;
  private fitAddon: FitAddon | null = null;
  private searchAddon: SearchAddon | null = null;
  private webglAddon: WebglAddon | null = null;
  private xtermEl: HTMLElement | null = null;
  private xtermHostEl: HTMLElement | null = null;
  private searchBarEl: HTMLElement | null = null;
  private searchInputEl: HTMLInputElement | null = null;
  private ptyManager: PtyManager;
  private terminalScope: Scope;
  private scopeActive = false;
  private resizeObserver: ResizeObserver | null = null;
  private resizeTimer: number | null = null;
  private configManager: ConfigManager;
  /** Profile chosen explicitly for this tab. `null` means: follow the default profile. */
  private profileOverride: string | null = null;

  /** The profile this tab uses: its own choice if it still exists, otherwise the default profile. */
  private get activeProfileName(): string {
    const cfg = this.configManager.get();
    const own = this.profileOverride;
    if (own && (cfg.profiles?.[own] || PREDEFINED_PROFILES[own])) return own;
    return cfg.defaultProfile ?? DEFAULT_PROFILE_NAME;
  }
  private lastMarkdownFile: TFile | null = null;
  private lastMarkdownView: MarkdownView | null = null;
  private moveWindowActionEl: HTMLElement;
  private initialCwd: string | null = null;
  private activityTimer: number | null = null;
  private lastInputAt = 0;
  private tabActivityState: 'idle' | 'busy' | 'unread' = 'idle';
  private isTabActive = false;
  private sessionCwd = '';
  private sessionShell = '';
  private dynamicTitle = '';
  private tabDotEl: HTMLElement | null = null;
  private tabPopoverEl: HTMLElement | null = null;
  private tabHeaderCleanup: (() => void) | null = null;
  private wikilinkHighlighter: WikilinkStreamHighlighter | null = null;

  constructor(
    leaf: WorkspaceLeaf,
    private readonly pluginDir: string,
    configManager: ConfigManager,
    private readonly openRuntimeSettings: () => void,
  ) {
    super(leaf);
    this.ptyManager = new PtyManager();
    this.terminalScope = new Scope();
    this.configManager = configManager;

    this.moveWindowActionEl = this.addAction('external-link', 'Move this terminal to a new window', () => {
      this.moveToNewWindow();
    });
    this.addAction('palette', 'Switch profile', () => this.showProfilePopup());
    this.addAction('file-plus-2', 'Capture terminal output to note', () => {
      void this.captureOutputToNote();
    });
    this.addAction('file-text', 'Insert full note content', () => {
      void this.sendNoteContentToTerminal();
    });
    this.addAction('quote', 'Insert selected text', () => this.sendSelectionToTerminal());
    this.addAction('file-symlink', 'Insert current note path', () => this.insertCurrentNotePath());
  }

  onPaneMenu(menu: Menu, source: string): void {
    const mod = Platform.isMacOS ? '⌘' : 'Ctrl+';
    const shift = Platform.isMacOS ? '⇧' : 'Shift+';
    menu.addItem((item) =>
      item
        .setTitle(`Search (${mod}F)`)
        .setIcon('search')
        .onClick(() => this.toggleSearchBar()),
    );
    menu.addItem((item) =>
      item
        .setTitle(`Clear terminal (${mod}${shift}K)`)
        .setIcon('eraser')
        .onClick(() => this.clearTerminal()),
    );
    menu.addSeparator();
    menu.addItem((item) =>
      item
        .setTitle('Environment variables')
        .setIcon('key-round')
        .onClick(() => this.showEnvPopup()),
    );
    menu.addSeparator();
    super.onPaneMenu(menu, source);
  }

  getViewType(): string {
    return TERMINAL_VIEW_TYPE;
  }

  getDisplayText(): string {
    if (this.dynamicTitle) {
      const short = this.dynamicTitle.length > 28 ? `${this.dynamicTitle.slice(0, 27)}…` : this.dynamicTitle;
      return `Terminal · ${short}`;
    }
    if (this.sessionCwd) {
      return `Terminal · ${path.basename(this.sessionCwd)}`;
    }
    return 'Vault Terminal';
  }

  getIcon(): string {
    return 'terminal';
  }

  async setState(state: { cwd?: string; profile?: string }, result: ViewStateResult): Promise<void> {
    if (typeof state?.cwd === 'string' && state.cwd.trim()) {
      this.initialCwd = state.cwd.trim();
    }
    if (typeof state?.profile === 'string' && state.profile) {
      this.profileOverride = state.profile;
      if (this.terminal) this.applyProfileTheme(this.activeProfileName);
    }
    await super.setState(state, result);
  }

  /** Stored in the workspace layout with this tab, so it disappears when the tab is closed. */
  getState(): Record<string, unknown> {
    const state: Record<string, unknown> = {};
    if (this.initialCwd) state.cwd = this.initialCwd;
    if (this.profileOverride) state.profile = this.profileOverride;
    return state;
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

    this.sessionCwd = this.initialCwd || this.configManager.getVaultRoot();
    this.sessionShell = detectShellCommand({ shellOverride: this.configManager.getShell() }).shell;
    updateLeafHeader(this.leaf);
    this.attachTabHeaderUI();

    const container = this.contentEl;
    container.empty();
    container.addClass('vault-terminal-container');

    this.createSearchBar(container);

    const xtermEl = container.createDiv({ cls: 'vault-terminal-xterm' });
    this.xtermEl = xtermEl;
    const xtermHostEl = xtermEl.createDiv({ cls: 'vault-terminal-xterm-host' });
    this.xtermHostEl = xtermHostEl;

    this.fitAddon = new FitAddon();
    this.searchAddon = new SearchAddon();
    const unicode11 = new Unicode11Addon();
    const opts = this.configManager.get().terminalOptions ?? {};
    await ensureFontsLoaded(
      this.pluginDir,
      [opts.fontFamily, opts.fallbackFontFamily],
      this.viewDocument(),
    );
    const initConfig = this.configManager.get();
    const profile = initConfig.profiles?.[this.activeProfileName] ?? PREDEFINED_PROFILES[this.activeProfileName];
    const obsidianBg = this.obsidianBackground();
    const resolvedBg = profile?.matchObsidianBackground
      ? (obsidianBg || '#1e1e1e')
      : (profile?.theme?.background ?? '#1e1e1e');
    this.terminal = new Terminal({
      allowProposedApi: true,
      fontFamily: this.resolvedFontFamily(),
      fontSize: this.resolvedFontSize(),
      lineHeight: this.resolvedLineHeight(),
      cursorStyle: opts.cursorStyle || 'block',
      scrollback: this.resolvedScrollback(),
      theme: { ...profile?.theme, background: resolvedBg },
    });
    this.terminal.loadAddon(this.fitAddon);
    this.terminal.loadAddon(this.searchAddon);
    this.terminal.loadAddon(unicode11);
    this.terminal.loadAddon(
      new WebLinksAddon((_e, uri) => {
        const webviewer = getEnabledInternalPlugin(this.app, 'webviewer');
        if (webviewer) {
          void this.app.workspace
            .getLeaf('tab')
            .setViewState({ type: 'webviewer', active: true, state: { url: uri, navigate: true } });
        } else {
          openExternalUrl(uri);
        }
      }),
    );
    this.terminal.unicode.activeVersion = '11';
    this.terminal.onTitleChange((title) => {
      this.dynamicTitle = title.trim();
      updateLeafHeader(this.leaf);
    });
    this.terminal.open(xtermHostEl);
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
        if (!this.terminal) return;
        const cfg = this.configManager.get();
        const o = cfg.terminalOptions ?? {};
        await ensureFontsLoaded(
          this.pluginDir,
          [o.fontFamily, o.fallbackFontFamily],
          this.viewDocument(),
        );
        const p =
          cfg.profiles?.[this.activeProfileName] ??
          cfg.profiles?.[cfg.defaultProfile ?? DEFAULT_PROFILE_NAME];
        this.terminal.options.fontFamily = this.resolvedFontFamily();
        this.terminal.options.fontSize = this.resolvedFontSize();
        this.terminal.options.lineHeight = this.resolvedLineHeight();
        this.terminal.options.cursorStyle = o.cursorStyle || 'block';
        this.terminal.options.scrollback = this.resolvedScrollback();
        this.wikilinkHighlighter?.setEnabled(this.highlightWikilinksEnabled());
        if (p) {
          const bg = p.matchObsidianBackground
            ? (this.obsidianBackground() || '#1e1e1e')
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

    this.terminalScope.register(['Mod'], 'f', (e) => {
      e.preventDefault();
      this.toggleSearchBar();
      return false;
    });
    this.terminalScope.register(['Mod', 'Shift'], 'k', (e) => {
      e.preventDefault();
      this.clearTerminal();
      return false;
    });

    const initialMd = this.app.workspace.getActiveViewOfType(MarkdownView);
    if (initialMd?.file) {
      this.lastMarkdownFile = initialMd.file;
      this.lastMarkdownView = initialMd;
    }
    this.registerEvent(
      this.app.workspace.on('active-leaf-change', (leaf) => {
        if (leaf?.view instanceof MarkdownView && leaf.view.file) {
          this.lastMarkdownFile = leaf.view.file;
          this.lastMarkdownView = leaf.view;
        }
        const isActive = leaf === this.leaf;
        this.syncTabDotActive(isActive);
        if (isActive && this.tabActivityState === 'unread') {
          this.setTabActivityState('idle');
        }
      }),
    );
    this.updateMoveWindowAction();
    this.registerEvent(
      this.app.workspace.on('layout-change', () => {
        this.updateMoveWindowAction();
        this.syncTabDotActive(this.isTerminalActive());
      }),
    );

    if (this.terminal.textarea) {
      this.terminal.textarea.addEventListener('focus', () => {
        this.syncTabDotActive(true);
        if (this.tabActivityState === 'unread') {
          this.setTabActivityState('idle');
        }
        if (!this.scopeActive) {
          this.app.keymap.pushScope(this.terminalScope);
          this.scopeActive = true;
        }
      });
      this.terminal.textarea.addEventListener('blur', () => {
        this.syncTabDotActive(
          this.app.workspace.getActiveViewOfType(TerminalView) === this ||
            this.app.workspace.getMostRecentLeaf() === this.leaf,
        );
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
        cwd: this.initialCwd ?? undefined,
        pluginDir: this.pluginDir,
        env: flattenEnvVars(config.env),
        locale: config.locale,
        appLocale: typeof getLanguage === 'function' ? getLanguage() : 'en',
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

    this.wikilinkHighlighter = new WikilinkStreamHighlighter(
      resolveObsidianLinkColorRgb(),
      (out) => this.terminal?.write(out),
    );
    this.wikilinkHighlighter.setEnabled(this.highlightWikilinksEnabled());
    this.registerEvent(
      this.app.workspace.on('css-change', () => {
        this.wikilinkHighlighter?.setRgb(resolveObsidianLinkColorRgb());
      }),
    );

    let receivedData = false;
    pty.onData((data) => {
      receivedData = true;
      this.wikilinkHighlighter?.write(data);
      this.markTerminalOutput(data);
    });
    pty.onExit(() => {
      if (!receivedData) {
        new Notice('Vault Terminal: Terminal session ended unexpectedly.');
      }
      this.leaf.detach();
    });
    this.terminal.onData((data) => {
      this.lastInputAt = Date.now();
      if (this.tabActivityState === 'unread') {
        this.setTabActivityState('idle');
      }
      this.ptyManager.write(data);
    });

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
    const dragDocs = new Set<Document>();
    const attachDragDocument = (doc: Document) => {
      if (dragDocs.has(doc)) return;
      dragDocs.add(doc);
      doc.addEventListener('dragover', onDocDragOver, true);
      doc.addEventListener('drop', onDocDrop, true);
    };
    attachDragDocument(activeDocument);
    attachDragDocument(this.viewDocument());
    this.registerEvent(
      this.app.workspace.on('window-open', (_workspaceWindow, win) => {
        attachDragDocument(win.document);
        void this.refreshFontsForDocument(win.document);
      }),
    );
    this.register(() => {
      for (const doc of dragDocs) {
        doc.removeEventListener('dragover', onDocDragOver, true);
        doc.removeEventListener('drop', onDocDrop, true);
      }
      dragDocs.clear();
    });

    this.resizeObserver = new ResizeObserver(() => {
      this.scheduleFitAndResizePty();
    });
    this.resizeObserver.observe(xtermHostEl);
  }

  async onClose(): Promise<void> {
    if (this.activityTimer) window.clearTimeout(this.activityTimer);
    this.wikilinkHighlighter?.dispose();
    this.setTabActivityState('idle');
    this.tabHeaderCleanup?.();
    this.hideTabPopover();
    if (this.scopeActive) {
      this.app.keymap.popScope(this.terminalScope);
      this.scopeActive = false;
    }
    if (this.resizeTimer) window.clearTimeout(this.resizeTimer);
    this.resizeObserver?.disconnect();
    this.ptyManager.kill();
    this.terminal?.dispose();
    this.xtermHostEl = null;
    this.xtermEl = null;
  }

  sendToTerminal(text: string, options?: { paste?: boolean }): void {
    if (options?.paste || text.includes('\n')) {
      this.terminal?.paste(text);
    } else {
      this.ptyManager.write(text);
    }
    this.terminal?.focus();
  }

  private attachTabHeaderUI(): void {
    this.tabHeaderCleanup?.();
    const header = getLeafTabHeaderEl(this.leaf);
    if (!header) return;

    const inner = header.querySelector<HTMLElement>('.workspace-tab-header-inner');
    if (inner) {
      const dot = inner.createSpan({ cls: 'vault-terminal-tab-dot' });
      const titleEl = inner.querySelector('.workspace-tab-header-inner-title');
      if (titleEl) {
        inner.insertBefore(dot, titleEl);
      }
      this.tabDotEl = dot;
    }

    const onEnter = () => this.showTabPopover(header);
    const onLeave = () => this.hideTabPopover();
    header.addEventListener('mouseenter', onEnter);
    header.addEventListener('mouseleave', onLeave);

    this.tabHeaderCleanup = () => {
      header.removeEventListener('mouseenter', onEnter);
      header.removeEventListener('mouseleave', onLeave);
      this.tabDotEl?.remove();
      this.tabDotEl = null;
      this.hideTabPopover();
      this.tabHeaderCleanup = null;
    };
    this.setTabActivityState(this.tabActivityState);
    this.syncTabDotActive(this.isTerminalActive());
  }

  private showTabPopover(anchor: HTMLElement): void {
    this.hideTabPopover();
    const doc = anchor.ownerDocument;
    const popover = doc.body.createDiv({ cls: 'vault-terminal-tab-popover' });

    const statusLabel =
      this.tabActivityState === 'busy'
        ? 'Running'
        : this.tabActivityState === 'unread'
          ? 'Finished'
          : 'Idle';
    const addRow = (label: string, value: string, dotState?: 'busy' | 'unread' | 'idle') => {
      const row = popover.createDiv({ cls: 'vault-terminal-tab-popover-row' });
      row.createSpan({ text: label, cls: 'vault-terminal-tab-popover-label' });
      const val = row.createSpan({ cls: 'vault-terminal-tab-popover-val' });
      if (dotState) {
        const dot = val.createSpan({ cls: 'vault-terminal-tab-dot' });
        dot.toggleClass('is-active', this.isTabActive);
        if (dotState === 'busy') dot.addClass('is-busy');
        else if (dotState === 'unread') dot.addClass('is-unread');
        else dot.addClass('is-idle');
      }
      val.appendText(value);
    };

    addRow('Status', statusLabel, this.tabActivityState);
    if (this.dynamicTitle) addRow('Title', this.dynamicTitle);
    addRow('Path', this.sessionCwd || this.configManager.getVaultRoot());
    addRow('Shell', this.sessionShell || 'default');
    addRow('Profile', this.activeProfileName);

    const rect = anchor.getBoundingClientRect();
    const popRect = popover.getBoundingClientRect();
    const viewportWidth = doc.defaultView?.innerWidth ?? window.innerWidth;
    const left = Math.min(rect.left, viewportWidth - popRect.width - 12);
    popover.style.left = `${Math.max(8, left)}px`;
    popover.style.top = `${rect.bottom + 6}px`;
    this.tabPopoverEl = popover;
  }

  private hideTabPopover(): void {
    this.tabPopoverEl?.remove();
    this.tabPopoverEl = null;
  }

  private isTerminalActive(): boolean {
    return (
      this.app.workspace.getActiveViewOfType(TerminalView) === this ||
      this.app.workspace.getMostRecentLeaf() === this.leaf ||
      (this.terminal?.textarea !== undefined &&
        this.terminal.textarea === this.viewDocument().activeElement)
    );
  }

  private syncTabDotActive(active: boolean): void {
    this.isTabActive = active;
    this.tabDotEl?.toggleClass('is-active', active);
    const header = getLeafTabHeaderEl(this.leaf);
    header?.toggleClass('is-vt-active', active);
  }

  private setTabActivityState(state: 'idle' | 'busy' | 'unread'): void {
    this.tabActivityState = state;
    this.tabDotEl?.toggleClass('is-busy', state === 'busy');
    this.tabDotEl?.toggleClass('is-unread', state === 'unread');
    this.tabDotEl?.toggleClass('is-idle', state === 'idle');
    const header = getLeafTabHeaderEl(this.leaf);
    if (!header) return;
    header.toggleClass('is-vt-busy', state === 'busy');
    header.toggleClass('is-vt-unread', state === 'unread');
  }

  private markTerminalOutput(data: string): void {
    if (Date.now() - this.lastInputAt < 120 && data.length <= 8) {
      return;
    }
    this.syncTabDotActive(this.isTerminalActive());
    this.setTabActivityState('busy');
    if (this.activityTimer) window.clearTimeout(this.activityTimer);
    this.activityTimer = window.setTimeout(() => {
      const isFocused = this.isTerminalActive();
      this.syncTabDotActive(isFocused);
      this.setTabActivityState(isFocused ? 'idle' : 'unread');
    }, 1500);
  }

  private showRuntimeRequiredDialog(): void {
    new RuntimeRequiredDialog(this.app, this.openRuntimeSettings).open();
  }

  private scheduleFitAndResizePty(): void {
    if (this.resizeTimer) window.clearTimeout(this.resizeTimer);
    this.resizeTimer = window.setTimeout(() => {
      (this.viewDocument().defaultView ?? window).requestAnimationFrame(() => this.fitAndResizePty());
    }, 50);
  }

  /** The document this view currently lives in (main window or a popout window). */
  private viewDocument(): Document {
    return this.containerEl.ownerDocument;
  }

  private obsidianBackground(): string {
    const doc = this.viewDocument();
    const view = doc.defaultView ?? window;
    return view.getComputedStyle(doc.body).getPropertyValue('--background-primary').trim();
  }

  /** Popout windows have their own FontFaceSet, so downloaded fonts must be registered there too. */
  private async refreshFontsForDocument(doc: Document): Promise<void> {
    const opts = this.configManager.get().terminalOptions;
    const loaded = await ensureFontsLoaded(this.pluginDir, [opts?.fontFamily, opts?.fallbackFontFamily], doc);
    if (!loaded || !this.terminal || this.viewDocument() !== doc) return;
    this.webglAddon?.clearTextureAtlas?.();
    this.terminal.clearTextureAtlas?.();
    this.scheduleFitAndResizePty();
  }

  private fitAndResizePty(): void {
    if (!this.terminal || !this.fitAddon || !this.xtermHostEl) return;
    if (this.xtermHostEl.clientWidth === 0 || this.xtermHostEl.clientHeight === 0) return;

    this.fitAddon.fit();
    this.ptyManager.resize(this.terminal.cols, this.terminal.rows);
    this.terminal.refresh(0, this.terminal.rows - 1);
  }

  private resolvedFontFamily(): string {
    const opts = this.configManager.get().terminalOptions;
    return (
      formatTerminalFontFamily(
        opts?.fontFamily,
        resolveObsidianMonospaceFont(),
        opts?.fallbackFontFamily,
      ) ?? 'monospace'
    );
  }

  private resolvedFontSize(): number {
    const raw = this.configManager.get().terminalOptions?.fontSize;
    if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 6 && raw <= 72) {
      return raw;
    }
    return DEFAULT_FONT_SIZE;
  }

  private resolvedLineHeight(): number {
    const raw = this.configManager.get().terminalOptions?.lineHeight;
    if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 1.0 && raw <= 3.0) {
      return raw;
    }
    return DEFAULT_LINE_HEIGHT;
  }

  private resolvedScrollback(): number {
    const raw = this.configManager.get().terminalOptions?.scrollback;
    if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
      return Math.min(Math.floor(raw), MAX_SCROLLBACK);
    }
    return DEFAULT_SCROLLBACK;
  }

  private highlightWikilinksEnabled(): boolean {
    return this.configManager.get().terminalOptions?.highlightWikilinks !== false;
  }

  private createSearchBar(container: HTMLElement): void {
    const bar = container.createDiv({ cls: 'vault-terminal-search-bar is-hidden' });
    this.searchBarEl = bar;

    const input = bar.createEl('input', {
      type: 'text',
      cls: 'vault-terminal-search-input',
      placeholder: 'Search terminal...',
    });
    this.searchInputEl = input;

    input.addEventListener('input', () => {
      if (input.value) {
        this.searchAddon?.findNext(input.value);
      } else {
        this.searchAddon?.clearDecorations();
      }
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (e.shiftKey) this.searchAddon?.findPrevious(input.value);
        else this.searchAddon?.findNext(input.value);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.toggleSearchBar(false);
      }
    });

    const prevBtn = bar.createEl('button', { cls: 'vault-terminal-icon-btn' });
    setIcon(prevBtn, 'chevron-up');
    prevBtn.addEventListener('click', () => {
      if (input.value) this.searchAddon?.findPrevious(input.value);
    });

    const nextBtn = bar.createEl('button', { cls: 'vault-terminal-icon-btn' });
    setIcon(nextBtn, 'chevron-down');
    nextBtn.addEventListener('click', () => {
      if (input.value) this.searchAddon?.findNext(input.value);
    });

    const closeBtn = bar.createEl('button', { cls: 'vault-terminal-icon-btn' });
    setIcon(closeBtn, 'x');
    closeBtn.addEventListener('click', () => this.toggleSearchBar(false));
  }

  private toggleSearchBar(force?: boolean): void {
    if (!this.searchBarEl) return;
    const show = force ?? this.searchBarEl.hasClass('is-hidden');
    this.searchBarEl.toggleClass('is-hidden', !show);
    if (show) {
      this.searchInputEl?.focus();
      this.searchInputEl?.select();
    } else {
      this.searchAddon?.clearDecorations();
      this.terminal?.focus();
    }
    this.scheduleFitAndResizePty();
  }

  private applyProfileTheme(profileName: string): void {
    if (!this.terminal || !this.xtermEl) return;
    const cfg = this.configManager.get();
    const profile = cfg.profiles?.[profileName] ?? PREDEFINED_PROFILES[profileName];
    if (!profile) return;

    const bg = profile.matchObsidianBackground
      ? (this.obsidianBackground() || '#1e1e1e')
      : (profile.theme.background ?? '#1e1e1e');
    this.terminal.options.theme = { ...profile.theme, background: bg };
    this.xtermEl.style.background = bg;
    this.webglAddon?.clearTextureAtlas?.();
    this.terminal.clearTextureAtlas?.();
  }

  private getTargetMarkdownViewAndFile(): { view: MarkdownView | null; file: TFile | null } {
    const active = this.app.workspace.getActiveViewOfType(MarkdownView);
    if (active?.file) {
      return { view: active, file: active.file };
    }
    if (this.lastMarkdownView?.containerEl?.isConnected && this.lastMarkdownView.file) {
      return { view: this.lastMarkdownView, file: this.lastMarkdownView.file };
    }
    if (this.lastMarkdownFile) {
      const mdLeaves = this.app.workspace.getLeavesOfType('markdown');
      const matching = mdLeaves.find(
        (l) => l.view instanceof MarkdownView && l.view.file?.path === this.lastMarkdownFile?.path,
      );
      return {
        view: matching?.view instanceof MarkdownView ? matching.view : null,
        file: this.lastMarkdownFile,
      };
    }
    const firstMd = this.app.workspace.getLeavesOfType('markdown')[0];
    if (firstMd?.view instanceof MarkdownView && firstMd.view.file) {
      return { view: firstMd.view, file: firstMd.view.file };
    }
    return { view: null, file: null };
  }

  private captureRecentLines(maxLines: number): string {
    if (!this.terminal) return '';
    return serializeRecentTerminalLines(this.terminal, maxLines);
  }

  clearTerminal(): void {
    this.terminal?.clear();
    this.terminal?.focus();
  }

  insertPath(vaultRelPath: string): void {
    const escaped = shellEscape(vaultRelPath, { shell: this.configManager.getShell() });
    this.sendToTerminal(escaped, { paste: true });
  }

  insertCurrentNotePath(): void {
    const { file } = this.getTargetMarkdownViewAndFile();
    if (!file) {
      new Notice('No active note.');
      return;
    }
    const escaped = shellEscape(file.path, { shell: this.configManager.getShell() });
    this.sendToTerminal(escaped, { paste: true });
  }

  private getMarkdownSelection(view: MarkdownView): string {
    const editorSelection = view.editor?.getSelection();
    if (editorSelection) return editorSelection;
    const domSelection = view.containerEl.ownerDocument.getSelection();
    if (
      domSelection &&
      !domSelection.isCollapsed &&
      domSelection.anchorNode &&
      view.contentEl.contains(domSelection.anchorNode)
    ) {
      return domSelection.toString();
    }
    return '';
  }

  sendSelectionToTerminal(): void {
    const { view } = this.getTargetMarkdownViewAndFile();
    let selection = view ? this.getMarkdownSelection(view) : '';
    if (!selection) {
      for (const leaf of this.app.workspace.getLeavesOfType('markdown')) {
        if (leaf.view instanceof MarkdownView) {
          selection = this.getMarkdownSelection(leaf.view);
          if (selection) break;
        }
      }
    }
    if (!selection) {
      new Notice('No selected text.');
      return;
    }
    this.sendToTerminal(selection, { paste: true });
  }

  async sendNoteContentToTerminal(): Promise<void> {
    const { file } = this.getTargetMarkdownViewAndFile();
    if (!file) {
      new Notice('No active note.');
      return;
    }
    const content = await this.app.vault.cachedRead(file);
    if (!content) {
      new Notice('Note is empty.');
      return;
    }
    this.sendToTerminal(content, { paste: true });
  }

  private showEnvPopup(): void {
    new EnvPopupModal(
      this.app,
      this.configManager.getVaultRoot(),
      this.pluginDir,
      this.configManager,
    ).open();
  }

  private showProfilePopup(): void {
    new ProfilePopupModal(
      this.app,
      this.configManager,
      this.activeProfileName,
      this.profileOverride === null,
      (name) => {
        this.profileOverride = name;
        this.applyProfileTheme(this.activeProfileName);
        this.app.workspace.requestSaveLayout();
      },
    ).open();
  }

  private isInPopoutWindow(): boolean {
    return this.leaf.getRoot() !== this.app.workspace.rootSplit;
  }

  private updateMoveWindowAction(): void {
    const inPopout = this.isInPopoutWindow();
    this.moveWindowActionEl.toggleClass('is-disabled', inPopout);
    this.moveWindowActionEl.setAttribute('aria-disabled', inPopout ? 'true' : 'false');
    this.moveWindowActionEl.setAttribute(
      'aria-label',
      inPopout ? 'Already in a separate window' : 'Move this terminal to a new window',
    );
  }

  private moveToNewWindow(): void {
    if (this.isInPopoutWindow()) return;
    try {
      this.app.workspace.moveLeafToPopout(this.leaf);
      this.updateMoveWindowAction();
    } catch (error) {
      console.error('Failed to move terminal to a new window', error);
      new Notice('Vault Terminal: Failed to move terminal to a new window.');
    }
  }

  async captureOutputToNote(): Promise<void> {
    const { file } = this.getTargetMarkdownViewAndFile();
    if (!file) {
      new Notice('No active note to append terminal output.');
      return;
    }

    if (this.terminal?.hasSelection()) {
      const selected = serializeTerminalSelection(this.terminal);
      if (selected) {
        const ts = formatTimestamp(new Date());
        const block = `\n## Terminal Output (${ts})\n\`\`\`vault-terminal\n${selected}\n\`\`\`\n`;
        await this.app.vault.append(file, block);
        new Notice(`Appended selection to ${file.basename}.`);
        return;
      }
    }

    const cfg = this.configManager.get().addToNote ?? { lines: 200, askLines: true };
    const appendOutput = async (lineCount: number) => {
      const output = this.captureRecentLines(lineCount);
      if (!output) {
        new Notice('Terminal buffer is empty.');
        return;
      }
      const ts = formatTimestamp(new Date());
      const block = `\n## Terminal Output (${ts})\n\`\`\`vault-terminal\n${output}\n\`\`\`\n`;
      await this.app.vault.append(file, block);
      new Notice(`Appended ${lineCount} lines to ${file.basename}.`);
    };

    if (cfg.askLines) {
      new AddToNoteLinesModal(this.app, cfg.lines, (lines) => {
        void appendOutput(lines);
      }).open();
    } else {
      await appendOutput(cfg.lines);
    }
  }
}
