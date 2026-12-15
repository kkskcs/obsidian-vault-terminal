import { App, TFile } from 'obsidian';
import { ActionDef, ActionParam, ConfigManager } from '../config/configManager';
import { ParamDialog } from '../ui/dialog';
import { removePluginCommand } from '../utils/obsidianInternals';
import { TemplateEngine } from './templateEngine';

export type ActionSendFn = (text: string, options?: { echo?: boolean }) => void;

export class ActionRegistry {
  private templateEngine = new TemplateEngine();
  private registeredActionIds = new Set<string>();

  constructor(
    private readonly app: App,
    private readonly config: ConfigManager,
  ) {}

  syncCommands(
    pluginId: string,
    addCommand: (id: string, name: string, callback: () => void) => void,
    send: ActionSendFn,
  ): void {
    for (const oldId of this.registeredActionIds) {
      removePluginCommand(this.app, `${pluginId}:action:${oldId}`);
    }
    this.registeredActionIds.clear();

    for (const action of this.config.getActions()) {
      this.registeredActionIds.add(action.id);
      addCommand(`action:${action.id}`, `Action: ${action.label}`, () => {
        void this.execute(action, send);
      });
    }
  }

  async execute(action: ActionDef, send: ActionSendFn): Promise<void> {
    const params = action.params ?? [];
    const promptParams = params.filter(
      (p): p is Extract<ActionParam, { type: 'prompt' }> => p.type === 'prompt',
    );

    if (promptParams.length > 0) {
      new ParamDialog(
        this.app,
        action.label,
        promptParams.map((p) => ({ key: p.key, placeholder: p.placeholder })),
        (promptValues) => {
          void this.dispatch(action, promptValues, send);
        },
      ).open();
      return;
    }

    await this.dispatch(action, {}, send);
  }

  async resolveParams(
    params: ActionParam[],
    promptValues: Record<string, string> = {},
  ): Promise<Record<string, string>> {
    const result: Record<string, string> = {};

    for (const param of params) {
      switch (param.type) {
        case 'snippet':
          result[param.key] = this.config.getSnippetById(param.id)?.template ?? '';
          break;
        case 'filePath':
          result[param.key] = param.path;
          break;
        case 'fileContent':
          result[param.key] = await this.readVaultFile(param.path);
          break;
        case 'currentFilePath':
          result[param.key] = this.app.workspace.getActiveFile()?.path ?? '';
          break;
        case 'currentFileContent': {
          const activeFile = this.app.workspace.getActiveFile();
          result[param.key] = activeFile ? await this.readTFile(activeFile) : '';
          break;
        }
        case 'selectedText':
          result[param.key] = this.app.workspace.activeEditor?.editor?.getSelection() ?? '';
          break;
        case 'text':
          result[param.key] = param.content;
          break;
        case 'prompt':
          result[param.key] = promptValues[param.key] ?? '';
          break;
      }
    }

    return result;
  }

  private async dispatch(
    action: ActionDef,
    promptValues: Record<string, string>,
    send: ActionSendFn,
  ): Promise<void> {
    const resolved = await this.resolveParams(action.params ?? [], promptValues);
    const rendered = this.templateEngine.render(action.template, resolved);
    send(rendered, { echo: action.echo });
  }

  private async readVaultFile(filePath: string): Promise<string> {
    if (!filePath) return '';
    try {
      const abstractFile = this.app.vault.getAbstractFileByPath(filePath);
      if (abstractFile && 'extension' in abstractFile) {
        return await this.readTFile(abstractFile as TFile);
      }
      if (this.app.vault.adapter?.read) {
        return await this.app.vault.adapter.read(filePath);
      }
    } catch {
      return '';
    }
    return '';
  }

  private async readTFile(file: TFile): Promise<string> {
    try {
      return await this.app.vault.cachedRead(file);
    } catch {
      return '';
    }
  }
}
