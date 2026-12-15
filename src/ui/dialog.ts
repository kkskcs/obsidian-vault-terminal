import { App, Modal } from 'obsidian';
import { openExternalUrl, RUNTIME_SETUP_URL } from './links';

export interface PromptParamSpec {
  key: string;
  placeholder?: string;
}

export class ParamDialog extends Modal {
  private result: Record<string, string> = {};

  constructor(
    app: App,
    private readonly dialogTitle: string,
    private readonly params: PromptParamSpec[],
    private readonly onSubmit: (params: Record<string, string>) => void,
  ) {
    super(app);
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl('h3', { text: this.dialogTitle });

    let firstInput: HTMLInputElement | null = null;
    for (const param of this.params) {
      const row = contentEl.createDiv({ cls: 'vault-terminal-dialog-row' });
      row.createEl('label', { text: param.key, cls: 'vault-terminal-dialog-label' });

      const input = row.createEl('input', {
        type: 'text',
        cls: 'vault-terminal-dialog-input',
        placeholder: param.placeholder ?? '',
      });
      if (!firstInput) firstInput = input;
      this.result[param.key] = '';
      input.addEventListener('input', () => {
        this.result[param.key] = input.value;
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this.submit();
        }
      });
    }

    const btnRow = contentEl.createDiv({ cls: 'vault-terminal-dialog-buttons' });
    btnRow.createEl('button', { text: 'Cancel' }).addEventListener('click', () => this.close());
    const okBtn = btnRow.createEl('button', { text: 'OK', cls: 'mod-cta' });
    okBtn.addEventListener('click', () => this.submit());

    firstInput?.focus();
  }

  onClose(): void {
    this.contentEl.empty();
  }

  private submit(): void {
    this.close();
    this.onSubmit({ ...this.result });
  }
}

export class RuntimeRequiredDialog extends Modal {
  constructor(
    app: App,
    private readonly onOpenRuntimeSettings: () => void,
  ) {
    super(app);
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();

    contentEl.createEl('h2', { text: 'Vault Terminal Runtime Required' });
    contentEl.createEl('p', {
      text: 'Vault Terminal needs a Python runtime before it can start a terminal session. Open Runtime settings to check the current status and setup options.',
    });
    contentEl.createEl('p').createEl('a', {
      text: 'README runtime setup guide',
      href: RUNTIME_SETUP_URL,
    }).addEventListener('click', (event) => {
      event.preventDefault();
      openExternalUrl(RUNTIME_SETUP_URL);
    });

    const btnRow = contentEl.createDiv({ cls: 'vault-terminal-dialog-buttons' });
    btnRow.createEl('button', { text: 'OK' }).addEventListener('click', () => this.close());
    const settingsBtn = btnRow.createEl('button', { text: 'Open Runtime Settings', cls: 'mod-cta' });
    settingsBtn.addEventListener('click', () => {
      this.close();
      this.onOpenRuntimeSettings();
    });
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
