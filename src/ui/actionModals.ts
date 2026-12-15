import { App, Modal, Notice, setIcon, Setting } from 'obsidian';
import {
  ActionDef,
  ActionParam,
  ActionVariant,
  ConfigManager,
  SnippetDef,
} from '../config/configManager';

export function slugifyId(label: string): string {
  const slug = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'item';
}

export class SnippetEditorModal extends Modal {
  private id: string;
  private label: string;
  private group: string;
  private description: string;
  private template: string;
  private idTouched: boolean;

  constructor(
    app: App,
    private readonly existingIds: Set<string>,
    private readonly onSubmit: (snippet: SnippetDef) => Promise<void> | void,
    initial?: Partial<SnippetDef>,
  ) {
    super(app);
    this.id = initial?.id ?? '';
    this.label = initial?.label ?? '';
    this.group = initial?.group ?? 'Common';
    this.description = initial?.description ?? '';
    this.template = initial?.template ?? '';
    this.idTouched = Boolean(initial?.id);
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl('h2', { text: this.idTouched ? 'Edit Snippet' : 'New Snippet' });

    let idInput: HTMLInputElement | null = null;

    new Setting(contentEl).setName('Label').addText((t) =>
      t
        .setPlaceholder('Wikilink Rule')
        .setValue(this.label)
        .onChange((v) => {
          this.label = v;
          if (!this.idTouched && idInput) {
            this.id = slugifyId(v);
            idInput.value = this.id;
          }
        }),
    );

    new Setting(contentEl).setName('ID').addText((t) => {
      idInput = t.inputEl;
      t.setPlaceholder('wikilink-rule')
        .setValue(this.id)
        .onChange((v) => {
          this.idTouched = true;
          this.id = v.trim();
        });
    });

    new Setting(contentEl).setName('Group').addText((t) =>
      t
        .setPlaceholder('Common')
        .setValue(this.group)
        .onChange((v) => {
          this.group = v;
        }),
    );

    new Setting(contentEl).setName('Description').addText((t) =>
      t
        .setPlaceholder('Optional description')
        .setValue(this.description)
        .onChange((v) => {
          this.description = v;
        }),
    );

    const tmplRow = contentEl.createDiv({ cls: 'vault-terminal-dialog-row' });
    tmplRow.createEl('label', { text: 'Template', cls: 'vault-terminal-dialog-label' });
    const textarea = tmplRow.createEl('textarea', {
      cls: 'vault-terminal-modal-textarea',
      placeholder: 'Reusable text template...',
    });
    textarea.value = this.template;
    textarea.addEventListener('input', () => {
      this.template = textarea.value;
    });

    new Setting(contentEl)
      .addButton((b) =>
        b
          .setButtonText('Save')
          .setCta()
          .onClick(async () => {
            const label = this.label.trim();
            const id = this.id.trim();
            if (!label || !id) {
              new Notice('Label and ID are required.');
              return;
            }
            if (this.existingIds.has(id)) {
              new Notice(`Snippet ID "${id}" already exists.`);
              return;
            }
            await this.onSubmit({
              id,
              label,
              group: this.group.trim() || 'Common',
              description: this.description.trim() || undefined,
              template: this.template,
            });
            this.close();
          }),
      )
      .addButton((b) => b.setButtonText('Cancel').onClick(() => this.close()));
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

const PARAM_TYPE_LABELS: Array<{ type: ActionParam['type']; label: string }> = [
  { type: 'prompt', label: 'Prompt (user input)' },
  { type: 'snippet', label: 'Snippet' },
  { type: 'currentFilePath', label: 'Current File Path' },
  { type: 'currentFileContent', label: 'Current File Content' },
  { type: 'selectedText', label: 'Selected Text' },
  { type: 'filePath', label: 'File Path' },
  { type: 'fileContent', label: 'File Content' },
  { type: 'text', label: 'Fixed Text' },
];

export class ActionEditorModal extends Modal {
  private id: string;
  private label: string;
  private icon: string;
  private variant: ActionVariant;
  private description: string;
  private template: string;
  private echo: boolean;
  private params: ActionParam[];
  private idTouched: boolean;
  private paramsContainer: HTMLElement | null = null;

  constructor(
    app: App,
    private readonly configManager: ConfigManager,
    private readonly existingIds: Set<string>,
    private readonly onSubmit: (action: ActionDef) => Promise<void> | void,
    initial?: Partial<ActionDef>,
  ) {
    super(app);
    this.id = initial?.id ?? '';
    this.label = initial?.label ?? '';
    this.icon = initial?.icon ?? 'terminal';
    this.variant = initial?.variant ?? 'default';
    this.description = initial?.description ?? '';
    this.template = initial?.template ?? '';
    this.echo = initial?.echo ?? true;
    this.params = initial?.params ? initial.params.map((p) => ({ ...p })) : [];
    this.idTouched = Boolean(initial?.id);
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl('h2', { text: this.idTouched ? 'Edit Action' : 'New Action' });

    let idInput: HTMLInputElement | null = null;

    new Setting(contentEl).setName('Label').addText((t) =>
      t
        .setPlaceholder('Claude Review')
        .setValue(this.label)
        .onChange((v) => {
          this.label = v;
          if (!this.idTouched && idInput) {
            this.id = slugifyId(v);
            idInput.value = this.id;
          }
        }),
    );

    new Setting(contentEl).setName('ID').addText((t) => {
      idInput = t.inputEl;
      t.setPlaceholder('claude-review')
        .setValue(this.id)
        .onChange((v) => {
          this.idTouched = true;
          this.id = v.trim();
        });
    });

    const iconSetting = new Setting(contentEl).setName('Icon');
    const iconPreview = iconSetting.controlEl.createSpan({ cls: 'vault-terminal-icon-preview' });
    setIcon(iconPreview, this.icon || 'terminal');
    iconSetting.addText((t) =>
      t
        .setPlaceholder('terminal')
        .setValue(this.icon)
        .onChange((v) => {
          this.icon = v.trim() || 'terminal';
          iconPreview.empty();
          setIcon(iconPreview, this.icon);
        }),
    );

    new Setting(contentEl).setName('Variant').addDropdown((dd) =>
      dd
        .addOption('default', 'Default')
        .addOption('claude', 'Claude')
        .addOption('codex', 'Codex')
        .addOption('gemini', 'Gemini')
        .setValue(this.variant)
        .onChange((v) => {
          this.variant = v as ActionVariant;
        }),
    );

    new Setting(contentEl).setName('Description').addText((t) =>
      t
        .setPlaceholder('Optional description')
        .setValue(this.description)
        .onChange((v) => {
          this.description = v;
        }),
    );

    new Setting(contentEl)
      .setName('Echo')
      .setDesc('Show input as typed command in terminal.')
      .addToggle((toggle) =>
        toggle.setValue(this.echo).onChange((v) => {
          this.echo = v;
        }),
      );

    const tmplRow = contentEl.createDiv({ cls: 'vault-terminal-dialog-row' });
    tmplRow.createEl('label', {
      text: 'Template (use {key} placeholders)',
      cls: 'vault-terminal-dialog-label',
    });
    const textarea = tmplRow.createEl('textarea', {
      cls: 'vault-terminal-modal-textarea',
      placeholder: 'find . -name {pattern}\n',
    });
    textarea.value = this.template;
    textarea.addEventListener('input', () => {
      this.template = textarea.value;
    });

    const paramsHeader = new Setting(contentEl)
      .setName('Parameters')
      .addButton((b) =>
        b.setButtonText('Add param').onClick(() => {
          this.params.push({ key: `param${this.params.length + 1}`, type: 'prompt', placeholder: '' });
          this.renderParams();
        }),
      );
    paramsHeader.settingEl.addClass('vault-terminal-params-header');

    this.paramsContainer = contentEl.createDiv({ cls: 'vault-terminal-params-list' });
    this.renderParams();

    new Setting(contentEl)
      .addButton((b) =>
        b
          .setButtonText('Save')
          .setCta()
          .onClick(async () => {
            const label = this.label.trim();
            const id = this.id.trim();
            if (!label || !id) {
              new Notice('Label and ID are required.');
              return;
            }
            if (this.existingIds.has(id)) {
              new Notice(`Action ID "${id}" already exists.`);
              return;
            }
            for (const p of this.params) {
              if (!p.key.trim()) {
                new Notice('All parameters must have a non-empty key.');
                return;
              }
            }
            await this.onSubmit({
              id,
              label,
              icon: this.icon.trim() || 'terminal',
              variant: this.variant,
              description: this.description.trim() || undefined,
              template: this.template,
              params: this.params.map((p) => ({ ...p, key: p.key.trim() })),
              echo: this.echo,
            });
            this.close();
          }),
      )
      .addButton((b) => b.setButtonText('Cancel').onClick(() => this.close()));
  }

  private renderParams(): void {
    const container = this.paramsContainer;
    if (!container) return;
    container.empty();

    if (this.params.length === 0) {
      container.createEl('p', { text: 'No parameters.', cls: 'vault-terminal-settings-empty' });
      return;
    }

    const snippets = this.configManager.getAllSnippets();

    this.params.forEach((param, index) => {
      const row = container.createDiv({ cls: 'vault-terminal-param-row' });

      const keyInput = row.createEl('input', {
        type: 'text',
        cls: 'vault-terminal-param-key',
        placeholder: 'key',
      });
      keyInput.value = param.key;
      keyInput.addEventListener('input', () => {
        param.key = keyInput.value;
      });

      const typeSelect = row.createEl('select', { cls: 'vault-terminal-param-type' });
      for (const opt of PARAM_TYPE_LABELS) {
        const el = typeSelect.createEl('option', { value: opt.type, text: opt.label });
        if (param.type === opt.type) el.selected = true;
      }
      typeSelect.addEventListener('change', () => {
        this.params[index] = this.createParamForType(param.key, typeSelect.value as ActionParam['type'], snippets);
        this.renderParams();
      });

      const valSlot = row.createDiv({ cls: 'vault-terminal-param-value' });
      if (param.type === 'snippet') {
        const sel = valSlot.createEl('select');
        for (const s of snippets) {
          const el = sel.createEl('option', { value: s.id, text: `${s.label} (${s.id})` });
          if (param.id === s.id) el.selected = true;
        }
        if (!param.id && snippets[0]) param.id = snippets[0].id;
        sel.addEventListener('change', () => {
          param.id = sel.value;
        });
      } else if (param.type === 'filePath' || param.type === 'fileContent') {
        const inp = valSlot.createEl('input', { type: 'text', placeholder: 'path/to/file.md' });
        inp.value = param.path;
        inp.addEventListener('input', () => {
          param.path = inp.value;
        });
      } else if (param.type === 'text') {
        const inp = valSlot.createEl('input', { type: 'text', placeholder: 'Fixed text' });
        inp.value = param.content;
        inp.addEventListener('input', () => {
          param.content = inp.value;
        });
      } else if (param.type === 'prompt') {
        const inp = valSlot.createEl('input', { type: 'text', placeholder: 'Placeholder text' });
        inp.value = param.placeholder ?? '';
        inp.addEventListener('input', () => {
          param.placeholder = inp.value;
        });
      } else {
        valSlot.createEl('span', { text: '(auto)', cls: 'vault-terminal-settings-empty' });
      }

      const removeBtn = row.createEl('button', { cls: 'vault-terminal-icon-btn' });
      setIcon(removeBtn, 'trash');
      removeBtn.addEventListener('click', () => {
        this.params.splice(index, 1);
        this.renderParams();
      });
    });
  }

  private createParamForType(
    key: string,
    type: ActionParam['type'],
    snippets: SnippetDef[],
  ): ActionParam {
    switch (type) {
      case 'snippet':
        return { key, type, id: snippets[0]?.id ?? '' };
      case 'filePath':
        return { key, type, path: '' };
      case 'fileContent':
        return { key, type, path: '' };
      case 'currentFilePath':
        return { key, type };
      case 'currentFileContent':
        return { key, type };
      case 'selectedText':
        return { key, type };
      case 'text':
        return { key, type, content: '' };
      case 'prompt':
        return { key, type, placeholder: '' };
    }
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
