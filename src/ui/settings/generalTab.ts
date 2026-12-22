import { App, Notice, Setting } from 'obsidian';
import {
  ConfigManager,
  LOCALE_OPTIONS,
  normalizeEnvEntry,
  OpenLocation,
} from '../../config/configManager';
import { buildAgentGuide } from '../../utils/agentGuide';
import { DEFAULT_FONT_SIZE, DEFAULT_LINE_HEIGHT, DEFAULT_SCROLLBACK } from '../../config/themeConstants';
import {
  DOWNLOADABLE_FONTS,
  downloadFont,
  ensureFontLoaded,
  findDownloadableFontByFamily,
  isFontDownloaded,
  removeDownloadedFont,
} from '../../utils/fonts';
import { getVaultNewLinkFormat } from '../../utils/obsidianInternals';
import { EnvVarModal } from '../modals';
import { createExpandableSection } from './shared';

export interface GeneralTabState {
  envSectionOpen: Record<string, boolean>;
}

export function renderGeneralTab(
  container: HTMLElement,
  app: App,
  pluginDir: string,
  configManager: ConfigManager,
  state: GeneralTabState,
  redisplay: () => void,
): void {
  renderTerminalOptions(container, pluginDir, configManager, redisplay);
  renderAddToNoteSection(container, app, configManager);
  renderEnvSection(container, app, configManager, state, redisplay);
}

function renderTerminalOptions(
  container: HTMLElement,
  pluginDir: string,
  configManager: ConfigManager,
  redisplay: () => void,
): void {
  container.createEl('h3', { text: 'Terminal Options' });

  const opts = configManager.get().terminalOptions ?? {};

  new Setting(container)
    .setName('Locale')
    .setDesc('Language and encoding for the terminal shell session.')
    .addDropdown((dd) => {
      dd.addOptions(LOCALE_OPTIONS);
      dd.setValue(configManager.get().locale ?? 'system').onChange(async (v) => {
        configManager.update({ locale: v });
        await configManager.save();
      });
      return dd;
    });

  const renderFontDropdown = (spec: {
    name: string;
    desc: string;
    emptyLabel: string;
    field: 'fontFamily' | 'fallbackFontFamily';
  }) => {
    const currentFont = opts[spec.field] ?? '';
    const selectedCatalogFont = findDownloadableFontByFamily(currentFont);
    const fontSetting = new Setting(container)
      .setName(spec.name)
      .setDesc(spec.desc)
      .addDropdown((dd) => {
        dd.addOption('', spec.emptyLabel);
        for (const font of DOWNLOADABLE_FONTS) {
          const suffix = isFontDownloaded(pluginDir, font) ? '(Downloaded)' : '(Download)';
          dd.addOption(font.fontFamily, `${font.label} ${suffix}`);
        }
        if (currentFont && !selectedCatalogFont) {
          dd.addOption(currentFont, `${currentFont} (Custom)`);
        }
        dd.setValue(currentFont).onChange(async (selectedFamily) => {
          if (!selectedFamily) {
            configManager.update({
              terminalOptions: { ...configManager.get().terminalOptions, [spec.field]: '' },
            });
            await configManager.save();
            redisplay();
            return;
          }

          const font = findDownloadableFontByFamily(selectedFamily);
          if (font && !isFontDownloaded(pluginDir, font)) {
            dd.setDisabled(true);
            new Notice(`Downloading ${font.label}...`);
            try {
              await downloadFont(pluginDir, font);
              await ensureFontLoaded(pluginDir, font.fontFamily);
              configManager.update({
                terminalOptions: {
                  ...configManager.get().terminalOptions,
                  [spec.field]: font.fontFamily,
                },
              });
              await configManager.save();
              new Notice(`${font.label} ready.`);
              redisplay();
            } catch (error) {
              console.error(`Failed to download font ${font.label}`, error);
              new Notice(`Failed to download ${font.label}.`);
              dd.setValue(configManager.get().terminalOptions?.[spec.field] ?? '');
              dd.setDisabled(false);
            }
            return;
          }

          await ensureFontLoaded(pluginDir, selectedFamily);
          configManager.update({
            terminalOptions: { ...configManager.get().terminalOptions, [spec.field]: selectedFamily },
          });
          await configManager.save();
          redisplay();
        });
        return dd;
      });

    if (selectedCatalogFont && isFontDownloaded(pluginDir, selectedCatalogFont)) {
      fontSetting.addExtraButton((b) =>
        b
          .setIcon('trash')
          .setTooltip('Remove downloaded font')
          .onClick(async () => {
            await removeDownloadedFont(pluginDir, selectedCatalogFont.id);
            const cur = configManager.get().terminalOptions;
            configManager.update({
              terminalOptions: {
                ...cur,
                fontFamily: cur?.fontFamily === selectedCatalogFont.fontFamily ? '' : cur?.fontFamily,
                fallbackFontFamily:
                  cur?.fallbackFontFamily === selectedCatalogFont.fontFamily
                    ? ''
                    : cur?.fallbackFontFamily,
              },
            });
            await configManager.save();
            new Notice(`Removed ${selectedCatalogFont.label}.`);
            redisplay();
          }),
      );
    }
  };

  renderFontDropdown({
    name: 'Font',
    desc: 'Use Obsidian monospace font or download a bundled terminal font.',
    emptyLabel: '⚙ System / Obsidian default',
    field: 'fontFamily',
  });

  renderFontDropdown({
    name: 'Fallback font',
    desc: 'Secondary font for characters not covered by the primary font (such as Korean or CJK glyphs).',
    emptyLabel: 'None',
    field: 'fallbackFontFamily',
  });

  new Setting(container)
    .setName('Font size')
    .setDesc('Font size in pixels (6–72).')
    .addText((t) =>
      t
        .setPlaceholder(String(DEFAULT_FONT_SIZE))
        .setValue(opts.fontSize !== undefined ? String(opts.fontSize) : '')
        .onChange(async (v) => {
          const trimmed = v.trim();
          if (!trimmed) {
            configManager.update({
              terminalOptions: { ...configManager.get().terminalOptions, fontSize: undefined },
            });
            await configManager.save();
            return;
          }
          const parsed = Number(trimmed);
          if (!Number.isInteger(parsed) || parsed < 6 || parsed > 72) {
            return;
          }
          configManager.update({
            terminalOptions: { ...configManager.get().terminalOptions, fontSize: parsed },
          });
          await configManager.save();
        }),
    );

  new Setting(container)
    .setName('Line height')
    .setDesc('Line height multiplier (1.0–3.0).')
    .addText((t) =>
      t
        .setPlaceholder(String(DEFAULT_LINE_HEIGHT))
        .setValue(opts.lineHeight !== undefined ? String(opts.lineHeight) : '')
        .onChange(async (v) => {
          const trimmed = v.trim();
          if (!trimmed) {
            configManager.update({
              terminalOptions: { ...configManager.get().terminalOptions, lineHeight: undefined },
            });
            await configManager.save();
            return;
          }
          const parsed = parseFloat(trimmed);
          if (!Number.isFinite(parsed) || parsed < 1.0 || parsed > 3.0) {
            return;
          }
          configManager.update({
            terminalOptions: { ...configManager.get().terminalOptions, lineHeight: parsed },
          });
          await configManager.save();
        }),
    );

  new Setting(container).setName('Cursor style').addDropdown((dd) =>
    dd
      .addOptions({ block: 'Block', underline: 'Underline', bar: 'Bar' })
      .setValue(opts.cursorStyle ?? 'block')
      .onChange(async (v) => {
        configManager.update({
          terminalOptions: {
            ...configManager.get().terminalOptions,
            cursorStyle: v as 'block' | 'underline' | 'bar',
          },
        });
        await configManager.save();
      }),
  );

  new Setting(container)
    .setName('Scrollback')
    .setDesc(`Number of lines to retain in scrollback buffer (default ${DEFAULT_SCROLLBACK}).`)
    .addText((t) =>
      t
        .setPlaceholder(String(DEFAULT_SCROLLBACK))
        .setValue(opts.scrollback !== undefined ? String(opts.scrollback) : '')
        .onChange(async (v) => {
          configManager.update({
            terminalOptions: {
              ...configManager.get().terminalOptions,
              scrollback: parseInt(v, 10) || undefined,
            },
          });
          await configManager.save();
        }),
    );

  const initialOpenBehavior = {
    location: 'split-down' as OpenLocation,
    pinned: true,
    ...configManager.get().openBehavior,
  };

  new Setting(container)
    .setName('Open location')
    .setDesc('Where a new terminal leaf should open relative to the currently active tab.')
    .addDropdown((dd) => {
      dd.addOptions({
        tab: 'New tab',
        'split-right': 'Split right',
        'split-left': 'Split left',
        'split-down': 'Split down',
        'split-up': 'Split up',
      });
      dd.setValue(initialOpenBehavior.location).onChange(async (v) => {
        const current = {
          location: 'split-down' as OpenLocation,
          pinned: true,
          ...configManager.get().openBehavior,
        };
        configManager.update({
          openBehavior: { ...current, location: v as OpenLocation },
        });
        await configManager.save();
      });
      return dd;
    });

  new Setting(container)
    .setName('Pin terminal leaf')
    .setDesc('Keep the terminal pinned so normal note navigation does not replace it.')
    .addToggle((toggle) =>
      toggle.setValue(initialOpenBehavior.pinned).onChange(async (v) => {
        const current = {
          location: 'split-down' as OpenLocation,
          pinned: true,
          ...configManager.get().openBehavior,
        };
        configManager.update({
          openBehavior: { ...current, pinned: v },
        });
        await configManager.save();
      }),
    );
}

function renderEnvSection(
  container: HTMLElement,
  app: App,
  configManager: ConfigManager,
  state: GeneralTabState,
  redisplay: () => void,
): void {
  container.createEl('h3', { text: 'Environment Variables' });

  const builtinVars = [
    { key: 'VAULT_ROOT', desc: 'Absolute path to the vault root directory' },
    { key: 'OBSIDIAN_PLUGIN_DIR', desc: 'Absolute path to this plugin directory' },
  ];

  const { body: builtinBody } = createExpandableSection({
    container,
    name: `Built-in (${builtinVars.length})`,
    summary: 'Read-only variables.',
    chips: builtinVars.map(({ key }) => key),
    initialOpen: state.envSectionOpen.builtin ?? false,
    selectable: true,
    onToggle: (open) => {
      state.envSectionOpen.builtin = open;
    },
  });

  for (const { key, desc } of builtinVars) {
    new Setting(builtinBody).setName(key).setDesc(desc);
  }
  container.createEl('hr', { cls: 'vault-terminal-settings-hr' });

  const env = configManager.get().env ?? {};
  const entries = Object.entries(env).map(
    ([key, entry]) => [key, normalizeEnvEntry(entry)] as const,
  );

  const { body: customBody } = createExpandableSection({
    container,
    name: `Custom (${entries.length})`,
    summary: 'User-defined environment variables.',
    chips: entries.map(([key]) => key),
    initialOpen: state.envSectionOpen.custom ?? false,
    selectable: true,
    onToggle: (open) => {
      state.envSectionOpen.custom = open;
    },
  });

  if (entries.length === 0) {
    customBody.createEl('p', {
      text: 'No environment variables defined.',
      cls: 'vault-terminal-settings-empty',
    });
  }

  for (const [key, envVar] of entries) {
    const s = new Setting(customBody).setName(key);
    s.nameEl.createSpan({ text: ' = ', cls: 'vault-terminal-env-sep' });
    s.nameEl.createSpan({ text: envVar.value, cls: 'vault-terminal-env-val' });
    if (envVar.description) {
      s.setDesc(envVar.description);
    }
    s.addExtraButton((b) =>
      b
        .setIcon('pencil')
        .setTooltip('Edit')
        .onClick(() => {
          new EnvVarModal(
            app,
            async (newKey, newValue, newDescription) => {
              const newEnv = { ...configManager.get().env };
              delete newEnv[key];
              newEnv[newKey] = {
                value: newValue,
                description: newDescription.trim() || undefined,
              };
              configManager.update({ env: newEnv });
              await configManager.save();
            },
            redisplay,
            key,
            envVar.value,
            envVar.description ?? '',
          ).open();
        }),
    ).addExtraButton((b) =>
      b
        .setIcon('trash')
        .setTooltip('Delete')
        .onClick(async () => {
          const newEnv = { ...configManager.get().env };
          delete newEnv[key];
          configManager.update({ env: newEnv });
          await configManager.save();
          redisplay();
        }),
    );
  }

  new Setting(customBody).addButton((b) =>
    b
      .setButtonText('Add variable')
      .setCta()
      .onClick(() => {
        new EnvVarModal(
          app,
          async (newKey, newValue, newDescription) => {
            const newEnv = {
              ...configManager.get().env,
              [newKey]: { value: newValue, description: newDescription.trim() || undefined },
            };
            configManager.update({ env: newEnv });
            await configManager.save();
          },
          redisplay,
        ).open();
      }),
  );
}


function renderAddToNoteSection(
  container: HTMLElement,
  app: App,
  configManager: ConfigManager,
): void {
  container.createEl('h3', { text: 'Note Integration' });

  const initial = configManager.get().addToNote ?? { lines: 200, askLines: true };

  new Setting(container)
    .setName('Default capture lines')
    .setDesc('Number of terminal output lines to capture.')
    .addText((t) =>
      t
        .setPlaceholder('200')
        .setValue(initial.lines.toString())
        .onChange(async (v) => {
          const current = configManager.get().addToNote ?? { lines: 200, askLines: true };
          const lines = parseInt(v, 10) || 200;
          configManager.update({ addToNote: { ...current, lines } });
          await configManager.save();
        }),
    );

  new Setting(container)
    .setName('Ask lines on capture')
    .setDesc('Show a dialog to confirm or change the line count each time.')
    .addToggle((toggle) =>
      toggle.setValue(initial.askLines).onChange(async (v) => {
        const current = configManager.get().addToNote ?? { lines: 200, askLines: true };
        configManager.update({ addToNote: { ...current, askLines: v } });
        await configManager.save();
      }),
    );

  const linkFormat = getVaultNewLinkFormat(app);
  new Setting(container)
    .setName('Highlight wikilinks')
    .setDesc('Color [[wikilinks]] in terminal output with your Obsidian link color. Applies to new output.')
    .addToggle((toggle) =>
      toggle
        .setValue(configManager.get().terminalOptions?.highlightWikilinks !== false)
        .onChange(async (v) => {
          configManager.update({
            terminalOptions: { ...configManager.get().terminalOptions, highlightWikilinks: v },
          });
          await configManager.save();
        }),
    );

  new Setting(container)
    .setName('AI Wikilink Guide')
    .setDesc(
      `Copy ready-to-paste instructions (${linkFormat} link format) for your vault's AGENTS.md, CLAUDE.md, or similar file.`,
    )
    .addButton((b) =>
      b.setButtonText('Copy for AGENTS.md').onClick(() => {
        void navigator.clipboard.writeText(buildAgentGuide(linkFormat, app.vault.configDir));
        new Notice('Copied agent instructions to clipboard.');
      }),
    );
}
