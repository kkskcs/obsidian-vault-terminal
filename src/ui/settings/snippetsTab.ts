import { App, Notice, Setting } from 'obsidian';
import { ConfigManager } from '../../config/configManager';
import { SnippetEditorModal } from '../actionModals';
import { ConfirmModal, TextPromptModal } from '../modals';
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
    text: 'Reusable text blocks for actions. Reference snippets in action params or copy them directly.',
    cls: 'vault-terminal-settings-desc',
  });

  const builtins = configManager.getBuiltinSnippets();
  const { body: builtinBody } = createExpandableSection({
    container,
    name: `Built-in (${builtins.length})`,
    summary: 'Read-only snippets provided by the plugin.',
    chips: builtins.map((s) => s.label),
    initialOpen: state.snippetGroupOpen['Built-in'] ?? false,
    onToggle: (open) => {
      state.snippetGroupOpen['Built-in'] = open;
    },
  });

  for (const snippet of builtins) {
    const preview = snippet.template.trim().split('\n').slice(0, 2).join(' / ');
    new Setting(builtinBody)
      .setName(snippet.label)
      .setDesc(`${snippet.id} · ${preview}`)
      .addExtraButton((b) =>
        b
          .setIcon('copy')
          .setTooltip('Copy template')
          .onClick(() => {
            void navigator.clipboard.writeText(snippet.template);
            new Notice(`Copied "${snippet.label}" to clipboard.`);
          }),
      );
  }

  container.createEl('hr', { cls: 'vault-terminal-settings-hr' });

  const customSnippets = configManager.getCustomSnippets();
  const detectedGroups = Array.from(
    new Set(customSnippets.map((s) => s.group?.trim() || 'Common')),
  );
  state.snippetGroups = Array.from(new Set(['Common', ...state.snippetGroups, ...detectedGroups]))
    .filter((g) => g.trim().length > 0 && g !== 'Built-in')
    .sort((a, b) => a.localeCompare(b));

  new Setting(container)
    .setName('Groups')
    .setDesc(
      buildTwoLineDesc('Create free-form groups and manage custom snippets inside each section.', [], false),
    )
    .addButton((b) =>
      b
        .setButtonText('Add group')
        .setCta()
        .onClick(() => {
          new TextPromptModal(app, 'Add Snippet Group', 'Group name', 'Common', (group) => {
            if (!state.snippetGroups.includes(group)) {
              state.snippetGroups = [...state.snippetGroups, group];
              state.snippetGroupOpen[group] = true;
              redisplay();
            }
          }).open();
        }),
    );

  const allIds = new Set(configManager.getAllSnippets().map((s) => s.id));

  for (const group of state.snippetGroups) {
    const groupSnippets = customSnippets.filter(
      (s) => (s.group?.trim() || 'Common') === group,
    );
    const { body: groupBody } = createExpandableSection({
      container,
      name: group,
      summary: `${groupSnippets.length} snippet(s)`,
      chips: groupSnippets.map((s) => s.label),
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

    for (const snippet of groupSnippets) {
      const preview = snippet.template.trim()
        ? snippet.template.trim().split('\n').slice(0, 2).join(' / ')
        : '(empty)';
      new Setting(groupBody)
        .setName(snippet.label)
        .setDesc(`${snippet.id} · ${preview}`)
        .addExtraButton((b) =>
          b
            .setIcon('copy')
            .setTooltip('Copy template')
            .onClick(() => {
              void navigator.clipboard.writeText(snippet.template);
              new Notice(`Copied "${snippet.label}" to clipboard.`);
            }),
        )
        .addExtraButton((b) =>
          b
            .setIcon('pencil')
            .setTooltip('Edit')
            .onClick(() => {
              const otherIds = new Set(allIds);
              otherIds.delete(snippet.id);
              new SnippetEditorModal(
                app,
                otherIds,
                async (updated) => {
                  const next = configManager
                    .getCustomSnippets()
                    .map((s) => (s.id === snippet.id ? updated : s));
                  configManager.update({ snippets: next });
                  await configManager.save();
                  redisplay();
                },
                snippet,
              ).open();
            }),
        )
        .addExtraButton((b) =>
          b
            .setIcon('trash')
            .setTooltip('Delete')
            .onClick(() => {
              new ConfirmModal(
                app,
                'Delete Snippet',
                `Delete snippet "${snippet.label}"?`,
                async () => {
                  const next = configManager
                    .getCustomSnippets()
                    .filter((s) => s.id !== snippet.id);
                  configManager.update({ snippets: next });
                  await configManager.save();
                  redisplay();
                },
                'Delete',
              ).open();
            }),
        );
    }

    new Setting(groupBody).addButton((b) =>
      b
        .setButtonText('Add snippet')
        .setCta()
        .onClick(() => {
          new SnippetEditorModal(
            app,
            allIds,
            async (created) => {
              const next = [...configManager.getCustomSnippets(), created];
              configManager.update({ snippets: next });
              await configManager.save();
              redisplay();
            },
            { group },
          ).open();
        }),
    );
  }
}
