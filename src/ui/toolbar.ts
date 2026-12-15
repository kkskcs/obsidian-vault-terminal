import { App, setIcon, setTooltip } from 'obsidian';
import { ActionVariant } from '../config/configManager';

export type ToolbarRenderItem =
  | {
      type: 'action';
      id: string;
      label: string;
      icon: string;
      variant?: ActionVariant;
      onClick: () => void;
    }
  | { type: 'divider' }
  | { type: 'spacer'; units: number };

export interface SystemButtonCallbacks {
  onEnvClick: () => void;
  onHistoryClick: () => void;
  onProfileClick: () => void;
  onFullscreenClick: () => void;
  onNewWindowClick: () => void;
  onNoteToTerminal: () => void;
  onTerminalToNote: () => void;
  onSearchClick: () => void;
}

type SystemButtonDef = {
  icon: string;
  tooltip: string;
  key: keyof SystemButtonCallbacks;
};

const SYSTEM_BUTTONS: SystemButtonDef[] = [
  { icon: 'key', tooltip: 'Env', key: 'onEnvClick' },
  { icon: 'clock', tooltip: 'History', key: 'onHistoryClick' },
  { icon: 'palette', tooltip: 'Profile', key: 'onProfileClick' },
  { icon: 'maximize-2', tooltip: 'Fullscreen', key: 'onFullscreenClick' },
  { icon: 'external-link', tooltip: 'New Window', key: 'onNewWindowClick' },
];

const BIDIR_BUTTONS: SystemButtonDef[] = [
  { icon: 'file-input', tooltip: 'Note → Terminal', key: 'onNoteToTerminal' },
  { icon: 'file-output', tooltip: 'Terminal → Note', key: 'onTerminalToNote' },
  { icon: 'search', tooltip: 'Search (Ctrl/Cmd+F)', key: 'onSearchClick' },
];

export class Toolbar {
  private items: ToolbarRenderItem[] = [];

  constructor(
    private readonly el: HTMLElement,
    private readonly app: App,
    private readonly callbacks: SystemButtonCallbacks,
  ) {}

  setItems(items: ToolbarRenderItem[]): void {
    this.items = items;
    this.render();
  }

  render(): void {
    this.el.empty();

    const systemGroup = this.el.createDiv({ cls: 'vault-terminal-toolbar-system' });
    for (const btn of SYSTEM_BUTTONS) {
      this.createIconButton(systemGroup, btn.icon, btn.tooltip, this.callbacks[btn.key]);
    }

    this.el.createDiv({ cls: 'vault-terminal-toolbar-divider' });

    const bidirGroup = this.el.createDiv({ cls: 'vault-terminal-toolbar-bidir' });
    for (const btn of BIDIR_BUTTONS) {
      this.createIconButton(bidirGroup, btn.icon, btn.tooltip, this.callbacks[btn.key]);
    }

    if (this.items.length > 0) {
      this.el.createDiv({ cls: 'vault-terminal-toolbar-separator' });
      const userGroup = this.el.createDiv({ cls: 'vault-terminal-toolbar-user' });
      for (const item of this.items) {
        if (item.type === 'divider') {
          userGroup.createDiv({ cls: 'vault-terminal-toolbar-divider' });
        } else if (item.type === 'spacer') {
          const spacer = userGroup.createDiv({ cls: 'vault-terminal-toolbar-spacer' });
          spacer.style.width = `${Math.max(1, item.units) * 12}px`;
        } else {
          const btn = this.createIconButton(userGroup, item.icon, item.label, item.onClick);
          if (item.variant && item.variant !== 'default') {
            btn.addClass(`vault-terminal-btn-variant-${item.variant}`);
          }
        }
      }
    }
  }

  private createIconButton(
    container: HTMLElement,
    icon: string,
    tooltip: string,
    onClick: () => void,
  ): HTMLElement {
    const btn = container.createEl('button', { cls: 'vault-terminal-icon-btn' });
    setIcon(btn, icon);
    setTooltip(btn, tooltip);
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      onClick();
    });
    return btn;
  }
}
