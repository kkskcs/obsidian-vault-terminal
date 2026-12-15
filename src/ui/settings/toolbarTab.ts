import { App, Notice, setIcon, Setting } from 'obsidian';
import { ActionGroupDef, ConfigManager, ToolbarItem } from '../../config/configManager';
import { ActionEditorModal } from '../actionModals';
import { ConfirmModal, TextPromptModal } from '../modals';
import { createExpandableSection } from './shared';

export interface ToolbarTabState {
  toolsSectionOpen: Record<string, boolean>;
}

export function renderToolbarTab(
  container: HTMLElement,
  app: App,
  configManager: ConfigManager,
  state: ToolbarTabState,
  redisplay: () => void,
): void {
  renderToolbarLayoutSection(container, configManager, redisplay);
  renderToolsSection(container, app, configManager, state, redisplay);
  renderActionGroupsSection(container, app, configManager, state, redisplay);
}

function renderToolbarLayoutSection(
  container: HTMLElement,
  configManager: ConfigManager,
  redisplay: () => void,
): void {
  container.createEl('h3', { text: 'Toolbar Layout' });
  container.createEl('p', {
    text: 'Configure the order of custom action buttons, dividers, and spacers in the terminal toolbar.',
    cls: 'vault-terminal-settings-desc',
  });

  const actions = configManager.getActions();
  const items = configManager.getToolbarItems();

  const saveItems = async (next: ToolbarItem[]) => {
    configManager.update({ toolbar: next });
    await configManager.save();
    redisplay();
  };

  if (items.length === 0) {
    container.createEl('p', {
      text: 'No custom toolbar items configured.',
      cls: 'vault-terminal-settings-empty',
    });
  }

  items.forEach((item, index) => {
    const setting = new Setting(container);
    if (item.type === 'action') {
      const action = configManager.getActionById(item.actionId);
      setting.setName(action ? action.label : `Missing (${item.actionId})`);
      setting.setDesc(action ? `${action.id}${action.variant && action.variant !== 'default' ? ` · ${action.variant}` : ''}` : 'Action not found');
      const icon = document.createElement('span');
      icon.style.marginRight = '8px';
      setIcon(icon, action?.icon ?? 'terminal');
      setting.nameEl.prepend(icon);
    } else if (item.type === 'divider') {
      setting.setName('Divider').setDesc('Vertical separator');
    } else {
      const units = item.units ?? 1;
      setting.setName(`Spacer (${units}u)`).setDesc(`${units * 12}px horizontal gap`);
      setting
        .addExtraButton((b) =>
          b
            .setIcon('minus')
            .setTooltip('Decrease width')
            .onClick(() => {
              const next = [...items];
              next[index] = { type: 'spacer', units: Math.max(1, units - 1) };
              void saveItems(next);
            }),
        )
        .addExtraButton((b) =>
          b
            .setIcon('plus')
            .setTooltip('Increase width')
            .onClick(() => {
              const next = [...items];
              next[index] = { type: 'spacer', units: Math.min(8, units + 1) };
              void saveItems(next);
            }),
        );
    }

    setting
      .addExtraButton((b) =>
        b
          .setIcon('arrow-up')
          .setTooltip('Move up')
          .setDisabled(index === 0)
          .onClick(() => {
            if (index === 0) return;
            const next = [...items];
            [next[index - 1], next[index]] = [next[index], next[index - 1]];
            void saveItems(next);
          }),
      )
      .addExtraButton((b) =>
        b
          .setIcon('arrow-down')
          .setTooltip('Move down')
          .setDisabled(index === items.length - 1)
          .onClick(() => {
            if (index >= items.length - 1) return;
            const next = [...items];
            [next[index], next[index + 1]] = [next[index + 1], next[index]];
            void saveItems(next);
          }),
      )
      .addExtraButton((b) =>
        b
          .setIcon('trash')
          .setTooltip('Remove')
          .onClick(() => {
            const next = items.filter((_, i) => i !== index);
            void saveItems(next);
          }),
      );
  });

  let selectedActionId = actions[0]?.id ?? '';
  const addBar = new Setting(container).setName('Add item');
  if (actions.length > 0) {
    addBar.addDropdown((dd) => {
      for (const a of actions) dd.addOption(a.id, a.label);
      dd.setValue(selectedActionId).onChange((v) => {
        selectedActionId = v;
      });
    });
    addBar.addButton((b) =>
      b
        .setButtonText('Add action')
        .setCta()
        .onClick(() => {
          if (!selectedActionId) return;
          void saveItems([...items, { type: 'action', actionId: selectedActionId }]);
        }),
    );
  }
  addBar
    .addButton((b) =>
      b.setButtonText('Add divider').onClick(() => {
        void saveItems([...items, { type: 'divider' }]);
      }),
    )
    .addButton((b) =>
      b.setButtonText('Add spacer').onClick(() => {
        void saveItems([...items, { type: 'spacer', units: 1 }]);
      }),
    );
}

function renderToolsSection(
  container: HTMLElement,
  app: App,
  configManager: ConfigManager,
  state: ToolbarTabState,
  redisplay: () => void,
): void {
  container.createEl('hr', { cls: 'vault-terminal-settings-hr' });
  container.createEl('h3', { text: 'Actions' });
  container.createEl('p', {
    text: 'Actions combine snippets, vault context, and prompts into terminal input.',
    cls: 'vault-terminal-settings-desc',
  });

  const builtinTools: Array<{ name: string; icon: string; desc: string }> = [
    { name: 'Env', icon: 'key', desc: 'Show environment variable helper.' },
    { name: 'History', icon: 'clock', desc: 'Show command/input history helper.' },
    { name: 'Profile', icon: 'palette', desc: 'Switch terminal profile quickly.' },
    { name: 'Fullscreen', icon: 'maximize-2', desc: 'Toggle terminal fullscreen mode.' },
    { name: 'New Window', icon: 'external-link', desc: 'Open terminal in a separate window.' },
    { name: 'Note → Terminal', icon: 'file-input', desc: 'Send note content or selection to terminal.' },
    { name: 'Terminal → Note', icon: 'file-output', desc: 'Capture terminal output into note.' },
  ];

  const { body: builtinBody } = createExpandableSection({
    container,
    name: `Built-in tools (${builtinTools.length})`,
    summary: 'Plugin-provided system buttons.',
    chips: builtinTools.map((tool) => tool.name),
    initialOpen: state.toolsSectionOpen.builtin ?? false,
    onToggle: (open) => {
      state.toolsSectionOpen.builtin = open;
    },
  });

  for (const tool of builtinTools) {
    const s = new Setting(builtinBody).setName(tool.name).setDesc(tool.desc);
    const icon = document.createElement('span');
    icon.style.marginRight = '8px';
    setIcon(icon, tool.icon);
    s.nameEl.prepend(icon);
  }

  const actions = configManager.getActions();
  const { body: customBody } = createExpandableSection({
    container,
    name: `Custom actions (${actions.length})`,
    summary: 'User-defined template actions.',
    chips: actions.map((action) => action.label),
    initialOpen: state.toolsSectionOpen.custom ?? true,
    onToggle: (open) => {
      state.toolsSectionOpen.custom = open;
    },
  });

  if (actions.length === 0) {
    customBody.createEl('p', {
      text: 'No custom actions defined.',
      cls: 'vault-terminal-settings-empty',
    });
  }

  const allIds = new Set(actions.map((a) => a.id));

  for (const action of actions) {
    const preview = action.template.trim().split('\n')[0] || '(empty)';
    const variantTag = action.variant && action.variant !== 'default' ? ` [${action.variant}]` : '';
    const s = new Setting(customBody)
      .setName(`${action.label}${variantTag}`)
      .setDesc(`${action.id} · ${preview}`)
      .addExtraButton((b) =>
        b
          .setIcon('pencil')
          .setTooltip('Edit')
          .onClick(() => {
            const otherIds = new Set(allIds);
            otherIds.delete(action.id);
            new ActionEditorModal(
              app,
              configManager,
              otherIds,
              async (updated) => {
                const nextActions = configManager
                  .getActions()
                  .map((a) => (a.id === action.id ? updated : a));
                const nextToolbar = configManager
                  .getToolbarItems()
                  .map((item) =>
                    item.type === 'action' && item.actionId === action.id
                      ? { type: 'action' as const, actionId: updated.id }
                      : item,
                  );
                const nextGroups = configManager.getActionGroups().map((g) => ({
                  ...g,
                  actionIds: g.actionIds.map((id) => (id === action.id ? updated.id : id)),
                }));
                configManager.update({
                  actions: nextActions,
                  toolbar: nextToolbar,
                  actionGroups: nextGroups,
                });
                await configManager.save();
                redisplay();
              },
              action,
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
              'Delete Action',
              `Delete action "${action.label}"? It will also be removed from the toolbar and groups.`,
              async () => {
                const nextActions = configManager.getActions().filter((a) => a.id !== action.id);
                const nextToolbar = configManager
                  .getToolbarItems()
                  .filter((item) => !(item.type === 'action' && item.actionId === action.id));
                const nextGroups = configManager.getActionGroups().map((g) => ({
                  ...g,
                  actionIds: g.actionIds.filter((id) => id !== action.id),
                }));
                configManager.update({
                  actions: nextActions,
                  toolbar: nextToolbar,
                  actionGroups: nextGroups,
                });
                await configManager.save();
                redisplay();
              },
              'Delete',
            ).open();
          }),
      );
    const icon = document.createElement('span');
    icon.style.marginRight = '8px';
    setIcon(icon, action.icon ?? 'terminal');
    s.nameEl.prepend(icon);
  }

  new Setting(customBody).addButton((b) =>
    b
      .setButtonText('Add action')
      .setCta()
      .onClick(() => {
        new ActionEditorModal(app, configManager, allIds, async (created) => {
          const nextActions = [...configManager.getActions(), created];
          configManager.update({ actions: nextActions });
          await configManager.save();
          redisplay();
        }).open();
      }),
  );
}

function renderActionGroupsSection(
  container: HTMLElement,
  app: App,
  configManager: ConfigManager,
  state: ToolbarTabState,
  redisplay: () => void,
): void {
  const groups = configManager.getActionGroups();
  const actions = configManager.getActions();

  const { body: groupsBody } = createExpandableSection({
    container,
    name: `Action Groups (${groups.length})`,
    summary: 'Organize actions into groups.',
    chips: groups.map((g) => g.label),
    initialOpen: state.toolsSectionOpen.groups ?? false,
    onToggle: (open) => {
      state.toolsSectionOpen.groups = open;
    },
  });

  for (const group of groups) {
    new Setting(groupsBody)
      .setName(group.label)
      .setDesc(`${group.actionIds.length} action(s): ${group.actionIds.join(', ') || 'none'}`)
      .addExtraButton((b) =>
        b
          .setIcon('trash')
          .setTooltip('Delete group')
          .onClick(() => {
            new ConfirmModal(
              app,
              'Delete Group',
              `Delete action group "${group.label}"?`,
              async () => {
                const next = configManager.getActionGroups().filter((g) => g.id !== group.id);
                configManager.update({ actionGroups: next });
                await configManager.save();
                redisplay();
              },
              'Delete',
            ).open();
          }),
      );

    if (actions.length > 0) {
      let addId = actions[0].id;
      new Setting(groupsBody)
        .setName(`Toggle action in "${group.label}"`)
        .addDropdown((dd) => {
          for (const a of actions) dd.addOption(a.id, a.label);
          dd.setValue(addId).onChange((v) => {
            addId = v;
          });
        })
        .addButton((b) =>
          b.setButtonText('Toggle').onClick(async () => {
            const has = group.actionIds.includes(addId);
            const nextIds = has
              ? group.actionIds.filter((id) => id !== addId)
              : [...group.actionIds, addId];
            const nextGroups: ActionGroupDef[] = configManager
              .getActionGroups()
              .map((g) => (g.id === group.id ? { ...g, actionIds: nextIds } : g));
            configManager.update({ actionGroups: nextGroups });
            await configManager.save();
            redisplay();
          }),
        );
    }
  }

  new Setting(groupsBody).addButton((b) =>
    b
      .setButtonText('Add group')
      .setCta()
      .onClick(() => {
        new TextPromptModal(app, 'New Action Group', 'Group name', 'AI', async (label) => {
          const id = label.toLowerCase().replace(/[^a-z0-9_-]+/g, '-') || 'group';
          if (configManager.getActionGroups().some((g) => g.id === id)) {
            new Notice(`Group "${id}" already exists.`);
            return;
          }
          const next = [...configManager.getActionGroups(), { id, label, actionIds: [] }];
          configManager.update({ actionGroups: next });
          await configManager.save();
          redisplay();
        }).open();
      }),
  );
}
