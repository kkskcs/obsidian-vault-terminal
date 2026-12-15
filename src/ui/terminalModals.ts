import { App, Modal, Notice, setIcon, Setting } from 'obsidian';
import { ConfigManager, normalizeEnvEntry } from '../config/configManager';
import { HistoryEntry } from '../terminal/history';

export class EnvPopupModal extends Modal {
  constructor(
    app: App,
    private readonly vaultRoot: string,
    private readonly pluginDir: string,
    private readonly configManager: ConfigManager,
  ) {
    super(app);
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl('h2', { text: 'Environment Variables' });

    const list = contentEl.createDiv({ cls: 'vault-terminal-popup-list' });
    const rows: Array<{ key: string; value: string; desc?: string }> = [
      { key: 'VAULT_ROOT', value: this.vaultRoot, desc: 'Vault root directory' },
      { key: 'OBSIDIAN_PLUGIN_DIR', value: this.pluginDir, desc: 'Plugin directory' },
    ];

    const customEnv = this.configManager.get().env ?? {};
    for (const [key, raw] of Object.entries(customEnv)) {
      const normalized = normalizeEnvEntry(raw);
      rows.push({ key, value: normalized.value, desc: normalized.description });
    }

    for (const row of rows) {
      const item = list.createDiv({ cls: 'vault-terminal-popup-item' });
      const info = item.createDiv({ cls: 'vault-terminal-popup-item-info' });
      info.createEl('div', { text: `${row.key} = ${row.value}`, cls: 'vault-terminal-popup-item-title' });
      if (row.desc) {
        info.createEl('div', { text: row.desc, cls: 'vault-terminal-popup-item-sub' });
      }
      const copyBtn = item.createEl('button', { cls: 'vault-terminal-icon-btn' });
      setIcon(copyBtn, 'copy');
      copyBtn.addEventListener('click', () => {
        void navigator.clipboard.writeText(row.value);
        new Notice(`Copied ${row.key} to clipboard.`);
      });
    }
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

export class HistoryPopupModal extends Modal {
  private query = '';
  private listEl: HTMLElement | null = null;

  constructor(
    app: App,
    private readonly entries: HistoryEntry[],
    private readonly onSelect: (command: string) => void,
  ) {
    super(app);
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl('h2', { text: 'Terminal History' });

    const searchInput = contentEl.createEl('input', {
      type: 'text',
      cls: 'vault-terminal-dialog-input vault-terminal-popup-search',
      placeholder: 'Search history...',
    });
    searchInput.addEventListener('input', () => {
      this.query = searchInput.value.toLowerCase();
      this.renderList();
    });
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const first = this.filteredEntries()[0];
        if (first) {
          this.close();
          this.onSelect(first.command);
        }
      }
    });

    this.listEl = contentEl.createDiv({ cls: 'vault-terminal-popup-list' });
    this.renderList();
    searchInput.focus();
  }

  private filteredEntries(): HistoryEntry[] {
    if (!this.query) return this.entries;
    return this.entries.filter((e) => e.command.toLowerCase().includes(this.query));
  }

  private renderList(): void {
    if (!this.listEl) return;
    this.listEl.empty();

    const filtered = this.filteredEntries();
    if (filtered.length === 0) {
      this.listEl.createEl('p', {
        text: 'No matching history entries.',
        cls: 'vault-terminal-settings-empty',
      });
      return;
    }

    for (const entry of filtered) {
      const item = this.listEl.createDiv({ cls: 'vault-terminal-popup-item is-clickable' });
      const info = item.createDiv({ cls: 'vault-terminal-popup-item-info' });
      info.createEl('div', { text: entry.command, cls: 'vault-terminal-popup-item-title' });
      info.createEl('div', { text: entry.timestamp, cls: 'vault-terminal-popup-item-sub' });
      item.addEventListener('click', () => {
        this.close();
        this.onSelect(entry.command);
      });
    }
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

export class ProfilePopupModal extends Modal {
  constructor(
    app: App,
    private readonly configManager: ConfigManager,
    private readonly activeProfile: string,
    private readonly onSelect: (profileName: string) => void,
  ) {
    super(app);
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl('h2', { text: 'Switch Profile' });

    const profiles = this.configManager.get().profiles ?? {};
    const list = contentEl.createDiv({ cls: 'vault-terminal-popup-list' });

    for (const [name, profile] of Object.entries(profiles)) {
      const item = list.createDiv({ cls: 'vault-terminal-popup-item is-clickable' });
      const left = item.createDiv({ cls: 'vault-terminal-popup-profile-left' });
      const swatch = left.createSpan({ cls: 'vault-terminal-profile-swatch' });
      swatch.style.background = profile.theme.background ?? '#1e1e1e';
      swatch.style.borderColor = profile.theme.foreground ?? '#d4d4d4';
      left.createSpan({ text: name, cls: 'vault-terminal-popup-item-title' });

      if (name === this.activeProfile) {
        item.createSpan({ text: 'Active', cls: 'vault-terminal-profile-default-chip' });
      }

      item.addEventListener('click', () => {
        this.close();
        this.onSelect(name);
      });
    }
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

export class AddToNoteLinesModal extends Modal {
  private value: string;

  constructor(
    app: App,
    private readonly defaultLines: number,
    private readonly onSubmit: (lines: number) => void,
  ) {
    super(app);
    this.value = String(defaultLines);
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl('h2', { text: 'Capture Terminal Output' });

    let inputEl: HTMLInputElement | null = null;
    new Setting(contentEl)
      .setName('Lines to capture')
      .setDesc(`Leave empty to use default (${this.defaultLines}).`)
      .addText((t) => {
        inputEl = t.inputEl;
        t.setPlaceholder(String(this.defaultLines))
          .setValue(this.value)
          .onChange((v) => {
            this.value = v;
          });
        t.inputEl.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            this.submit();
          }
        });
      });

    const btnRow = contentEl.createDiv({ cls: 'vault-terminal-dialog-buttons' });
    btnRow.createEl('button', { text: 'Cancel' }).addEventListener('click', () => this.close());
    btnRow.createEl('button', { text: 'Append', cls: 'mod-cta' }).addEventListener('click', () => this.submit());

    const focusEl = inputEl as HTMLInputElement | null;
    focusEl?.focus();
    focusEl?.select();
  }

  private submit(): void {
    const parsed = parseInt(this.value.trim(), 10);
    const lines = Number.isInteger(parsed) && parsed > 0 ? parsed : this.defaultLines;
    this.close();
    this.onSubmit(lines);
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
