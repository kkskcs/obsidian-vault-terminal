import { Notice, setIcon, Setting } from 'obsidian';
import { ConfigManager } from '../../config/configManager';
import { VT_ICON } from '../iconRegistry';
import { createExpandableSection } from './shared';

export type ToolbarDraftItem =
  | { type: 'tool'; toolId: string }
  | { type: 'divider' }
  | { type: 'spacer'; units: number };

export interface ToolbarTabState {
  toolsSectionOpen: Record<string, boolean>;
  toolbarRowsDraft: ToolbarDraftItem[][] | null;
  toolbarRowOpen: Record<number, boolean>;
}

export function renderToolbarTab(
  container: HTMLElement,
  configManager: ConfigManager,
  state: ToolbarTabState,
  redisplay: () => void,
): void {
  renderToolbarOrderSection(container, configManager, state, redisplay);
  renderToolsSection(container, configManager, state);
}

function renderToolsSection(
  container: HTMLElement,
  configManager: ConfigManager,
  state: ToolbarTabState,
): void {
  container.createEl('h3', { text: 'Tools' });
  container.createEl('p', {
    text: 'Tools are runnable buttons. Most custom tools should reference snippets.',
    cls: 'vault-terminal-settings-desc',
  });

  const builtinTools: Array<{ name: string; icon: string; desc: string }> = [
    { name: 'Env', icon: 'key', desc: 'Show environment variable helper.' },
    { name: 'History', icon: 'clock', desc: 'Show command/input history helper.' },
    { name: 'Profile', icon: 'palette', desc: 'Switch terminal profile quickly.' },
    { name: 'Fullscreen', icon: 'maximize-2', desc: 'Toggle terminal fullscreen mode.' },
    { name: 'New Window', icon: 'external-link', desc: 'Open terminal in a separate window.' },
    {
      name: 'Note → Terminal',
      icon: 'file-input',
      desc: 'Send note content or selection to terminal.',
    },
    { name: 'Terminal → Note', icon: 'file-output', desc: 'Capture terminal output into note.' },
  ];
  const actions = (configManager.get().actions ?? []).filter(
    (action) => action.mode !== 'passthrough',
  );

  const { body: builtinBody } = createExpandableSection({
    container,
    name: `Built-in tools (${builtinTools.length})`,
    summary: 'Plugin-provided tools.',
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

  container.createEl('hr', { cls: 'vault-terminal-settings-hr' });

  const { body: customBody } = createExpandableSection({
    container,
    name: `Custom tools (${actions.length})`,
    summary: 'User-defined tools for snippets/scripts.',
    chips: actions.map((action) => action.label),
    initialOpen: state.toolsSectionOpen.custom ?? false,
    onToggle: (open) => {
      state.toolsSectionOpen.custom = open;
    },
  });

  if (actions.length === 0) {
    customBody.createEl('p', {
      text: 'No custom tools defined.',
      cls: 'vault-terminal-settings-empty',
    });
  }

  for (const action of actions) {
    const s = new Setting(customBody)
      .setName(action.label)
      .setDesc(`${action.mode}${action.command ? ` · ${action.command}` : ''}`)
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
    const icon = document.createElement('span');
    icon.style.marginRight = '8px';
    setIcon(icon, action.icon ?? 'terminal');
    s.nameEl.prepend(icon);
  }

  new Setting(customBody).addButton((b) =>
    b
      .setButtonText('Add tool')
      .setCta()
      .onClick(() => {}),
  );
}

function renderToolbarOrderSection(
  container: HTMLElement,
  configManager: ConfigManager,
  state: ToolbarTabState,
  redisplay: () => void,
): void {
  container.createEl('h3', { text: 'Toolbar Order' });
  container.createEl('p', { text: 'Add toolbar rows.', cls: 'vault-terminal-settings-desc' });

  const config = configManager.get();
  const actions = config.actions ?? [];
  const toolActions = actions.filter((a) => a.mode !== 'passthrough');
  if (!state.toolbarRowsDraft) {
    const legacy = (config.toolbar ?? []).filter((id) => toolActions.some((a) => a.id === id));
    state.toolbarRowsDraft = [0, 1].map((i) =>
      legacy[i] ? [{ type: 'tool', toolId: legacy[i] } as ToolbarDraftItem] : [],
    );
    if (!state.toolbarRowsDraft[0][0] && toolActions[0]) {
      state.toolbarRowsDraft[0] = [{ type: 'tool', toolId: toolActions[0].id }];
    }
  }

  state.toolbarRowsDraft.forEach((row, rowIndex) => {
    const item = row[0];
    const rowLabel = rowIndex === 0 ? 'Top' : 'Bottom';

    const rowSetting = new Setting(container)
      .setName(rowLabel)
      .addExtraButton((b) => {
        b.setIcon('plus')
          .setTooltip('Tool')
          .onClick(() => {
            const firstTool = toolActions[0]?.id;
            if (!firstTool) return;
            const rows = [...(state.toolbarRowsDraft ?? [])];
            rows[rowIndex] = [{ type: 'tool', toolId: firstTool }];
            state.toolbarRowsDraft = rows;
            redisplay();
          });
        return b;
      })
      .addExtraButton((b) => {
        b.setIcon(VT_ICON.toolbarDivider)
          .setTooltip('Divider')
          .onClick(() => {
            const rows = [...(state.toolbarRowsDraft ?? [])];
            rows[rowIndex] = [{ type: 'divider' }];
            state.toolbarRowsDraft = rows;
            redisplay();
          });
        return b;
      })
      .addExtraButton((b) => {
        b.setIcon('square-dashed')
          .setTooltip('Spacer')
          .onClick(() => {
            const rows = [...(state.toolbarRowsDraft ?? [])];
            rows[rowIndex] = [{ type: 'spacer', units: 1 }];
            state.toolbarRowsDraft = rows;
            redisplay();
          });
        return b;
      });
    rowSetting.controlEl.createEl('span', { cls: 'vault-terminal-profile-expand-spacer' });
    rowSetting.controlEl.createEl('span', { cls: 'vault-terminal-profile-expand-spacer' });
    rowSetting.controlEl.createEl('span', { cls: 'vault-terminal-profile-expand-spacer' });
    rowSetting.addToggle((toggle) =>
      toggle.setValue(rowIndex === 0 ? true : !!item).onChange((v) => {
        const rows = [...(state.toolbarRowsDraft ?? [])];
        if (!v) {
          if (rowIndex === 0) return;
          rows[rowIndex] = [];
        } else if (!rows[rowIndex][0]) {
          const firstTool = toolActions[0]?.id;
          if (firstTool) rows[rowIndex] = [{ type: 'tool', toolId: firstTool }];
        }
        state.toolbarRowsDraft = rows;
        redisplay();
      }),
    );

    const rowBody = container.createDiv({ cls: 'vault-terminal-profile-inline-editor' });
    rowBody.toggleClass('is-open', state.toolbarRowOpen[rowIndex] ?? false);

    rowSetting.addExtraButton((b) => {
      const isOpen = state.toolbarRowOpen[rowIndex] ?? false;
      b.setIcon(isOpen ? 'chevron-up' : 'chevron-down').setTooltip('Expand');
      b.onClick(() => {
        const next = !(state.toolbarRowOpen[rowIndex] ?? false);
        state.toolbarRowOpen[rowIndex] = next;
        rowBody.toggleClass('is-open', next);
        b.setIcon(next ? 'chevron-up' : 'chevron-down');
      });
      return b;
    });

    if (item?.type === 'tool') {
      let currentToolId = item.toolId;
      new Setting(rowBody)
        .setName('Tool')
        .addDropdown((dd) => {
          for (const tool of toolActions) dd.addOption(tool.id, tool.label);
          dd.setValue(currentToolId).onChange((v) => {
            currentToolId = v;
          });
          return dd;
        })
        .addExtraButton((b) =>
          b
            .setIcon('check')
            .setTooltip('Apply')
            .onClick(() => {
              const rows = [...(state.toolbarRowsDraft ?? [])];
              rows[rowIndex] = [{ type: 'tool', toolId: currentToolId }];
              state.toolbarRowsDraft = rows;
              redisplay();
            }),
        );
    } else if (item?.type === 'spacer') {
      let units = String(item.units);
      new Setting(rowBody)
        .setName('Spacer units')
        .addText((t) =>
          t.setValue(units).onChange((v) => {
            units = v;
          }),
        )
        .addExtraButton((b) =>
          b
            .setIcon('check')
            .setTooltip('Apply')
            .onClick(() => {
              const parsed = Math.max(1, parseInt(units, 10) || 1);
              const rows = [...(state.toolbarRowsDraft ?? [])];
              rows[rowIndex] = [{ type: 'spacer', units: parsed }];
              state.toolbarRowsDraft = rows;
              redisplay();
            }),
        );
    } else if (item?.type === 'divider') {
      rowBody.createEl('p', { text: 'Divider', cls: 'vault-terminal-settings-empty' });
    }
  });

  new Setting(container)
    .setName('Reset to defaults')
    .setDesc('Restore toolbar rows from current registered toolbar tools.')
    .addExtraButton((b) =>
      b
        .setIcon('rotate-ccw')
        .setTooltip('Reset')
        .onClick(() => {
          const legacy = (configManager.get().toolbar ?? []).filter((id) =>
            toolActions.some((a) => a.id === id),
          );
          state.toolbarRowsDraft = [0, 1].map((i) =>
            legacy[i] ? [{ type: 'tool', toolId: legacy[i] } as ToolbarDraftItem] : [],
          );
          if (!state.toolbarRowsDraft[0][0] && toolActions[0]) {
            state.toolbarRowsDraft[0] = [{ type: 'tool', toolId: toolActions[0].id }];
          }
          new Notice('Toolbar rows reset.');
          redisplay();
        }),
    );
}
