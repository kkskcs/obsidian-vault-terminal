import { setIcon, setTooltip } from 'obsidian';
import { VT_ICON } from './iconRegistry';

export interface ToolbarCallbacks {
  onNoteToTerminalClick: (event: MouseEvent) => void;
  onTerminalToNoteClick: () => void;
  onSearchClick: () => void;
  onMoreClick: (event: MouseEvent) => void;
}

export class Toolbar {
  constructor(
    private readonly el: HTMLElement,
    private readonly callbacks: ToolbarCallbacks,
  ) {
    this.render();
  }

  render(): void {
    this.el.empty();

    const primary = this.el.createDiv({ cls: 'vault-terminal-toolbar-primary' });

    this.createPillButton(
      primary,
      VT_ICON.noteToTerminal,
      'Send',
      'Send from note to terminal',
      (e) => this.callbacks.onNoteToTerminalClick(e),
      true,
    );

    this.createPillButton(
      primary,
      VT_ICON.terminalToNote,
      'Capture',
      'Capture terminal output to note',
      () => this.callbacks.onTerminalToNoteClick(),
      false,
    );

    const utils = this.el.createDiv({ cls: 'vault-terminal-toolbar-utils' });
    this.createIconButton(utils, 'search', 'Search (Ctrl/Cmd+F)', () =>
      this.callbacks.onSearchClick(),
    );
    this.createIconButton(utils, 'ellipsis', 'Terminal options', (e) =>
      this.callbacks.onMoreClick(e),
    );
  }

  private createPillButton(
    container: HTMLElement,
    icon: string,
    label: string,
    tooltip: string,
    onClick: (event: MouseEvent) => void,
    withChevron: boolean,
  ): HTMLElement {
    const btn = container.createEl('button', { cls: 'vault-terminal-toolbar-pill' });
    const iconEl = btn.createSpan({ cls: 'vault-terminal-toolbar-pill-icon' });
    setIcon(iconEl, icon);
    btn.createSpan({ text: label, cls: 'vault-terminal-toolbar-pill-label' });
    if (withChevron) {
      const chevronEl = btn.createSpan({ cls: 'vault-terminal-toolbar-pill-chevron' });
      setIcon(chevronEl, 'chevron-down');
    }
    setTooltip(btn, tooltip);
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      onClick(e);
    });
    return btn;
  }

  private createIconButton(
    container: HTMLElement,
    icon: string,
    tooltip: string,
    onClick: (event: MouseEvent) => void,
  ): HTMLElement {
    const btn = container.createEl('button', { cls: 'vault-terminal-icon-btn' });
    setIcon(btn, icon);
    setTooltip(btn, tooltip);
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      onClick(e);
    });
    return btn;
  }
}
