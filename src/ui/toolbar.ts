import { setIcon, setTooltip } from 'obsidian';

export interface ToolbarCallbacks {
  onInsertNotePath: () => void;
  onInsertSelection: () => void;
  onInsertNoteContent: () => void;
  onCaptureToNote: () => void;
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
    this.createIconButton(primary, 'file-symlink', 'Insert current note path', () =>
      this.callbacks.onInsertNotePath(),
    );
    this.createIconButton(primary, 'quote', 'Insert selected text', () =>
      this.callbacks.onInsertSelection(),
    );
    this.createIconButton(primary, 'file-text', 'Insert full note content', () =>
      this.callbacks.onInsertNoteContent(),
    );

    primary.createDiv({ cls: 'vault-terminal-toolbar-divider' });

    this.createIconButton(primary, 'file-plus-2', 'Capture terminal output to note', () =>
      this.callbacks.onCaptureToNote(),
    );

    const utils = this.el.createDiv({ cls: 'vault-terminal-toolbar-utils' });
    this.createIconButton(utils, 'search', 'Search (Ctrl/Cmd+F)', () =>
      this.callbacks.onSearchClick(),
    );
    this.createIconButton(utils, 'more-horizontal', 'More options', (e) =>
      this.callbacks.onMoreClick(e),
    );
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
