import { App, Modal, Notice, Setting } from 'obsidian';

export class EnvVarModal extends Modal {
  private key: string;
  private value: string;
  private description: string;
  private submitted = false;

  constructor(
    app: App,
    private readonly onSubmit: (key: string, value: string, description: string) => Promise<void>,
    private readonly afterClose?: () => void,
    initialKey = '',
    initialValue = '',
    initialDescription = '',
  ) {
    super(app);
    this.key = initialKey;
    this.value = initialValue;
    this.description = initialDescription;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.createEl('h2', { text: 'Environment Variable' });

    new Setting(contentEl)
      .setName('Key')
      .addText((t) =>
        t.setValue(this.key).onChange((v) => {
          this.key = v;
        }),
      );

    new Setting(contentEl)
      .setName('Value')
      .addText((t) =>
        t.setValue(this.value).onChange((v) => {
          this.value = v;
        }),
      );

    new Setting(contentEl)
      .setName('Description')
      .setDesc('Optional note shown in the expanded list.')
      .addText((t) =>
        t.setValue(this.description).onChange((v) => {
          this.description = v;
        }),
      );

    new Setting(contentEl)
      .addButton((b) =>
        b
          .setButtonText('Confirm')
          .setCta()
          .onClick(async () => {
            const trimmedKey = this.key.trim();
            if (!trimmedKey || /[\s=]/.test(trimmedKey)) {
              new Notice('Environment variable key must be non-empty and contain no spaces or "=".');
              return;
            }
            await this.onSubmit(trimmedKey, this.value, this.description);
            this.submitted = true;
            this.close();
          }),
      )
      .addButton((b) =>
        b.setButtonText('Cancel').onClick(() => {
          this.close();
        }),
      );
  }

  onClose(): void {
    this.contentEl.empty();
    if (this.submitted) this.afterClose?.();
  }
}

export class ProfileNameModal extends Modal {
  private name: string = '';
  private submitted = false;

  constructor(
    app: App,
    private readonly existingNames: Set<string>,
    private readonly onSubmit: (name: string) => Promise<void>,
    private readonly afterClose?: () => void,
    initialName = '',
  ) {
    super(app);
    this.name = initialName;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.createEl('h2', { text: this.name ? 'Rename Profile' : 'New Profile Name' });

    new Setting(contentEl)
      .setName('Name')
      .addText((t) =>
        t.setValue(this.name).onChange((v) => {
          this.name = v;
        }),
      );

    new Setting(contentEl)
      .addButton((b) =>
        b
          .setButtonText('Confirm')
          .setCta()
          .onClick(async () => {
            if (!this.name.trim()) {
              new Notice('Profile name cannot be empty.');
              return;
            }
            if (this.existingNames.has(this.name.trim())) {
              new Notice(`Profile "${this.name.trim()}" already exists.`);
              return;
            }
            await this.onSubmit(this.name.trim());
            this.submitted = true;
            this.close();
          }),
      )
      .addButton((b) =>
        b.setButtonText('Cancel').onClick(() => {
          this.close();
        }),
      );
  }

  onClose(): void {
    this.contentEl.empty();
    if (this.submitted) this.afterClose?.();
  }
}

export class ConfirmModal extends Modal {
  constructor(
    app: App,
    private readonly titleText: string,
    private readonly message: string,
    private readonly onConfirm: () => Promise<void> | void,
    private readonly confirmText = 'Confirm',
  ) {
    super(app);
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.createEl('h2', { text: this.titleText });
    contentEl.createEl('p', { text: this.message });

    new Setting(contentEl)
      .addButton((b) =>
        b
          .setButtonText(this.confirmText)
          .setWarning()
          .onClick(async () => {
            await this.onConfirm();
            this.close();
          }),
      )
      .addButton((b) => b.setButtonText('Cancel').onClick(() => this.close()));
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

export class TextPromptModal extends Modal {
  private value: string;

  constructor(
    app: App,
    private readonly titleText: string,
    private readonly label: string,
    private readonly placeholder: string,
    private readonly onSubmit: (value: string) => Promise<void> | void,
    initialValue = '',
  ) {
    super(app);
    this.value = initialValue;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.createEl('h2', { text: this.titleText });

    new Setting(contentEl)
      .setName(this.label)
      .addText((t) =>
        t
          .setPlaceholder(this.placeholder)
          .setValue(this.value)
          .onChange((v) => {
            this.value = v;
          }),
      );

    new Setting(contentEl)
      .addButton((b) =>
        b
          .setButtonText('Confirm')
          .setCta()
          .onClick(async () => {
            const trimmed = this.value.trim();
            if (!trimmed) {
              new Notice(`${this.label} cannot be empty.`);
              return;
            }
            await this.onSubmit(trimmed);
            this.close();
          }),
      )
      .addButton((b) => b.setButtonText('Cancel').onClick(() => this.close()));
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
