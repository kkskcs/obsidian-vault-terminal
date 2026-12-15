import { App, Setting } from 'obsidian';
import { ConfigManager } from '../../config/configManager';
import { TextPromptModal } from '../modals';
import { buildTwoLineDesc, createExpandableSection } from './shared';

export interface SnippetsTabState {
  snippetGroups: string[];
  snippetGroupOpen: Record<string, boolean>;
}

export function renderSnippetsTab(
  container: HTMLElement,
  app: App,
  configManager: ConfigManager,
  state: SnippetsTabState,
  redisplay: () => void,
): void {
  container.createEl('h3', { text: 'Snippets' });
  container.createEl('p', {
    text: 'Reusable text blocks for terminal input. Use {{key}} placeholders for prompt-time substitution.',
    cls: 'vault-terminal-settings-desc',
  });

  const actions = configManager.get().actions ?? [];
  const snippetLike = actions.filter((action) => action.mode === 'template');
  const detectedGroups = Array.from(
    new Set(snippetLike.map((action) => action.group?.trim() || 'Common')),
  );
  state.snippetGroups = Array.from(new Set(['Common', ...state.snippetGroups, ...detectedGroups]))
    .filter((g) => g.trim().length > 0)
    .sort((a, b) => a.localeCompare(b));

  new Setting(container)
    .setName('Groups')
    .setDesc(
      buildTwoLineDesc('Create free-form groups and manage snippets inside each section.', [], false),
    )
    .addButton((b) =>
      b
        .setButtonText('Add group')
        .setCta()
        .onClick(() => {
          new TextPromptModal(app, 'Add Snippet Group', 'Group name', 'Common', (group) => {
            if (!state.snippetGroups.includes(group)) {
              state.snippetGroups = [...state.snippetGroups, group];
              redisplay();
            }
          }).open();
        }),
    );

  for (const group of state.snippetGroups) {
    const groupSnippets = snippetLike.filter(
      (action) => (action.group?.trim() || 'Common') === group,
    );
    const { body: groupBody } = createExpandableSection({
      container,
      name: group,
      summary: `${groupSnippets.length} snippet(s)`,
      chips: groupSnippets.map((action) => action.label),
      initialOpen: state.snippetGroupOpen[group] ?? false,
      onToggle: (open) => {
        state.snippetGroupOpen[group] = open;
      },
    });

    if (groupSnippets.length === 0) {
      groupBody.createEl('p', {
        text: 'No snippets in this group.',
        cls: 'vault-terminal-settings-empty',
      });
    }

    for (const action of groupSnippets) {
      const preview = action.command?.trim()
        ? action.command.trim().split('\n').slice(0, 2).join(' / ')
        : '(empty)';
      new Setting(groupBody)
        .setName(action.label)
        .setDesc(preview)
        .addExtraButton((b) =>
          b
            .setIcon('pencil')
            .setTooltip('Edit')
            .onClick(() => {}),
        )
        .addExtraButton((b) =>
          b
            .setIcon('trash')
            .setTooltip('Delete')
            .onClick(() => {}),
        );
    }

    new Setting(groupBody).addButton((b) =>
      b
        .setButtonText('Add snippet')
        .setCta()
        .onClick(() => {}),
    );
  }
}
