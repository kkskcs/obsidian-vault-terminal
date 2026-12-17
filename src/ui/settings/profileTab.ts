import { App, Notice, Setting } from 'obsidian';
import {
  cloneProfile,
  ConfigManager,
  PREDEFINED_PROFILES,
  ProfileTheme,
} from '../../config/configManager';
import { PRESET_DEFINITIONS } from '../../config/presets';
import {
  ANSI_COLOR_LABELS,
  ANSI_PALETTE_KEYS,
  DEFAULT_PROFILE_NAME,
} from '../../config/themeConstants';
import { ConfirmModal, ProfileNameModal } from '../modals';

export function renderProfileTab(
  container: HTMLElement,
  app: App,
  configManager: ConfigManager,
  redisplay: () => void,
): void {
  const config = configManager.get();
  const profiles = config.profiles ?? {};
  const profileNames = Object.keys(profiles);

  new Setting(container)
    .setName('Default profile')
    .setDesc('Used by every terminal that has no profile of its own. Tabs where you picked a profile keep theirs.')
    .addDropdown((dd) => {
      for (const name of profileNames) dd.addOption(name, name);
      dd.setValue(config.defaultProfile ?? DEFAULT_PROFILE_NAME).onChange(async (v) => {
        configManager.update({ defaultProfile: v });
        await configManager.save();
        redisplay();
      });
    });

  const existingNames = new Set(profileNames);
  const presetKeys = Object.keys(PREDEFINED_PROFILES).sort((a, b) =>
    a.localeCompare(b, 'en', { sensitivity: 'base' }),
  );
  const presetOptions: Record<string, string> = {};
  for (const n of presetKeys) presetOptions[n] = n;

  const describePreset = (id: string): string => {
    const source = PRESET_DEFINITIONS[id]?.source;
    const base = 'Copy a built-in preset as a new profile.';
    return source ? `${base} Colors: ${source.scheme} (${source.project}, ${source.license}).` : base;
  };

  let selectedPreset = presetKeys.includes(DEFAULT_PROFILE_NAME) ? DEFAULT_PROFILE_NAME : (presetKeys[0] ?? '');
  const addProfileSetting = new Setting(container)
    .setName('Add profile')
    .setDesc(describePreset(selectedPreset));

  const initTheme = PREDEFINED_PROFILES[selectedPreset]?.theme ?? ({} as ProfileTheme);
  const presetBgFgEl = addProfileSetting.controlEl.appendChild(buildBgFgSwatch(initTheme));
  const presetPaletteEl = addProfileSetting.controlEl.appendChild(buildPaletteSwatch(initTheme));
  presetPaletteEl.addClass('vault-terminal-palette-swatch-spaced');

  addProfileSetting.controlEl.createEl('span', {
    text: 'preset',
    cls: 'vault-terminal-settings-inline-label',
  });

  addProfileSetting.addDropdown((dd) => {
    dd.addOptions(presetOptions);
    dd.setValue(selectedPreset).onChange((v) => {
      selectedPreset = v;
      addProfileSetting.setDesc(describePreset(v));
      const t = PREDEFINED_PROFILES[v]?.theme;
      if (t) {
        presetBgFgEl.style.background = t.background ?? '#1e1e1e';
        presetBgFgEl.style.color = t.foreground ?? '#d4d4d4';
        const cells = presetPaletteEl.querySelectorAll('span');
        cells.forEach((cell, i) => {
          (cell as HTMLElement).style.background =
            (t[ANSI_PALETTE_KEYS[i]] as string | undefined) ?? '#888';
        });
      }
    });
    return dd;
  });

  addProfileSetting.addExtraButton((b) =>
    b
      .setIcon('plus')
      .setTooltip('Add')
      .onClick(() => {
        const suggestedName = uniqueProfileName(selectedPreset, existingNames);
        new ProfileNameModal(
          app,
          existingNames,
          async (name) => {
            const newProfiles = {
              ...configManager.get().profiles,
              [name]: cloneProfile(PREDEFINED_PROFILES[selectedPreset]),
            };
            configManager.update({ profiles: newProfiles });
            await configManager.save();
          },
          redisplay,
          suggestedName,
        ).open();
      }),
  );

  new Setting(container)
    .setName('Reset all profiles')
    .setDesc('Restore all profiles to defaults and remove custom ones.')
    .addButton((b) =>
      b
        .setButtonText('Reset')
        .setWarning()
        .onClick(() => {
          new ConfirmModal(
            app,
            'Reset Profiles',
            'Reset all profiles to defaults? Custom profiles will be deleted.',
            async () => {
              configManager.update({
                profiles: {
                  [DEFAULT_PROFILE_NAME]: cloneProfile(PREDEFINED_PROFILES[DEFAULT_PROFILE_NAME]),
                },
                defaultProfile: DEFAULT_PROFILE_NAME,
              });
              await configManager.save();
              new Notice('Profiles reset to defaults.');
              redisplay();
            },
            'Reset',
          ).open();
        }),
    );

  container.createEl('hr', { cls: 'vault-terminal-settings-hr' });
  container.createEl('p', {
    text: `Profiles (${profileNames.length})`,
    cls: 'vault-terminal-settings-section-label',
  });

  for (const name of profileNames) {
    const theme = profiles[name].theme;
    const isDefault = name === (config.defaultProfile ?? DEFAULT_PROFILE_NAME);
    const setting = new Setting(container).setName(name);
    const starEl = document.createElement('span');
    starEl.textContent = isDefault ? '★ ' : '☆ ';
    starEl.style.color = isDefault ? 'var(--color-yellow)' : 'var(--text-faint)';

    const bgFgEl = buildBgFgSwatch(theme);
    const paletteEl = buildPaletteSwatch(theme);

    setting.nameEl.style.fontWeight = 'normal';
    const nameText = setting.nameEl.childNodes[0];
    if (nameText) {
      const bold = document.createElement('span');
      bold.className = 'vault-terminal-profile-name';
      bold.textContent = name;
      setting.nameEl.replaceChild(bold, nameText);
    }
    setting.nameEl.prepend(paletteEl);
    setting.nameEl.prepend(bgFgEl);
    setting.nameEl.prepend(starEl);

    const idx = profileNames.indexOf(name);
    setting
      .addExtraButton((b) => {
        b.setIcon('arrow-up').setTooltip('Move up');
        if (idx === 0) b.setDisabled(true);
        else
          b.onClick(async () => {
            const cfg = configManager.get();
            const names = Object.keys(cfg.profiles ?? {});
            const i = names.indexOf(name);
            [names[i - 1], names[i]] = [names[i], names[i - 1]];
            const reordered = Object.fromEntries(names.map((n) => [n, cfg.profiles![n]]));
            configManager.update({ profiles: reordered });
            await configManager.save();
            redisplay();
          });
        return b;
      })
      .addExtraButton((b) => {
        b.setIcon('arrow-down').setTooltip('Move down');
        if (idx === profileNames.length - 1) b.setDisabled(true);
        else
          b.onClick(async () => {
            const cfg = configManager.get();
            const names = Object.keys(cfg.profiles ?? {});
            const i = names.indexOf(name);
            [names[i], names[i + 1]] = [names[i + 1], names[i]];
            const reordered = Object.fromEntries(names.map((n) => [n, cfg.profiles![n]]));
            configManager.update({ profiles: reordered });
            await configManager.save();
            redisplay();
          });
        return b;
      })
      .addExtraButton((b) =>
        b
          .setIcon('pencil')
          .setTooltip('Rename')
          .onClick(() => {
            const currentNames = new Set(Object.keys(configManager.get().profiles ?? {}));
            currentNames.delete(name);
            new ProfileNameModal(
              app,
              currentNames,
              async (newName) => {
                const cfg = configManager.get();
                const updatedProfiles = { ...cfg.profiles };
                updatedProfiles[newName] = updatedProfiles[name];
                delete updatedProfiles[name];
                configManager.update({
                  profiles: updatedProfiles,
                  defaultProfile: cfg.defaultProfile === name ? newName : cfg.defaultProfile,
                });
                await configManager.save();
              },
              redisplay,
              name,
            ).open();
          }),
      )
      .addExtraButton((b) => {
        b.setIcon('trash').setTooltip('Delete');
        if (profileNames.length <= 1) {
          b.setDisabled(true);
        } else {
          b.onClick(() => {
            new ConfirmModal(
              app,
              'Delete Profile',
              `Delete profile "${name}"?`,
              async () => {
                const newProfiles = { ...configManager.get().profiles };
                delete newProfiles[name];
                const currentDefault = configManager.get().defaultProfile;
                const newDefault =
                  currentDefault === name ? Object.keys(newProfiles)[0] : currentDefault;
                configManager.update({ profiles: newProfiles, defaultProfile: newDefault });
                await configManager.save();
                redisplay();
              },
              'Delete',
            ).open();
          });
        }
        return b;
      });

    setting.controlEl.createEl('span', { cls: 'vault-terminal-profile-expand-spacer' });

    let isOpen = false;
    setting.setDesc('');
    const editorEl = container.createDiv({ cls: 'vault-terminal-profile-inline-editor' });
    setting.addExtraButton((b) => {
      b.setIcon('chevron-down').setTooltip('Expand');
      b.onClick(() => {
        isOpen = !isOpen;
        editorEl.toggleClass('is-open', isOpen);
        b.setIcon(isOpen ? 'chevron-up' : 'chevron-down');
      });
      return b;
    });

    renderProfileEditor(editorEl, name, theme, configManager, bgFgEl);
  }
}

function buildPaletteSwatch(theme: ProfileTheme): HTMLElement {
  const wrap = document.createElement('span');
  wrap.className = 'vault-terminal-palette-swatch';
  for (const key of ANSI_PALETTE_KEYS) {
    const cell = document.createElement('span');
    cell.className = 'vault-terminal-palette-swatch-cell';
    cell.style.background = (theme[key] as string | undefined) ?? '#888';
    wrap.appendChild(cell);
  }
  return wrap;
}

function buildBgFgSwatch(theme: ProfileTheme): HTMLElement {
  const el = document.createElement('span');
  el.textContent = 'Aa';
  el.className = 'vault-terminal-bgfg-swatch';
  el.style.background = theme.background ?? '#1e1e1e';
  el.style.color = theme.foreground ?? '#d4d4d4';
  return el;
}

function uniqueProfileName(base: string, existing: Set<string>): string {
  if (!existing.has(base)) return base;
  let i = 2;
  while (existing.has(`${base} ${i}`)) i++;
  return `${base} ${i}`;
}

function renderProfileEditor(
  container: HTMLElement,
  name: string,
  theme: ProfileTheme,
  configManager: ConfigManager,
  bgFgSwatch: HTMLElement,
): void {
  const profileData = (configManager.get().profiles ?? {})[name];

  new Setting(container)
    .setName('Match Obsidian background')
    .setDesc('Use the current Obsidian theme background color instead of the profile color.')
    .addToggle((toggle) =>
      toggle.setValue(profileData?.matchObsidianBackground ?? false).onChange(async (v) => {
        const profiles = configManager.get().profiles ?? {};
        configManager.update({
          profiles: { ...profiles, [name]: { ...profiles[name], matchObsidianBackground: v } },
        });
        await configManager.save();
      }),
    );

  container.createEl('p', { text: 'Base', cls: 'vault-terminal-settings-section-label' });

  new Setting(container).setName('Background').addColorPicker((cp) =>
    cp.setValue(theme.background ?? '#1e1e1e').onChange(async (v) => {
      const profiles = configManager.get().profiles ?? {};
      configManager.update({
        profiles: {
          ...profiles,
          [name]: { ...profiles[name], theme: { ...profiles[name].theme, background: v } },
        },
      });
      await configManager.save();
      bgFgSwatch.style.backgroundColor = v;
    }),
  );

  new Setting(container).setName('Foreground').addColorPicker((cp) =>
    cp.setValue(theme.foreground ?? '#d4d4d4').onChange(async (v) => {
      const profiles = configManager.get().profiles ?? {};
      configManager.update({
        profiles: {
          ...profiles,
          [name]: { ...profiles[name], theme: { ...profiles[name].theme, foreground: v } },
        },
      });
      await configManager.save();
      bgFgSwatch.style.color = v;
    }),
  );

  new Setting(container).setName('Cursor').addColorPicker((cp) =>
    cp.setValue(theme.cursor ?? '#d4d4d4').onChange(async (v) => {
      const profiles = configManager.get().profiles ?? {};
      configManager.update({
        profiles: {
          ...profiles,
          [name]: { ...profiles[name], theme: { ...profiles[name].theme, cursor: v } },
        },
      });
      await configManager.save();
    }),
  );

  container.createEl('p', { text: 'ANSI Palette', cls: 'vault-terminal-settings-section-label' });

  const grid = container.createDiv({ cls: 'vault-terminal-ansi-grid' });
  for (const { key, label } of ANSI_COLOR_LABELS) {
    const cell = grid.createDiv({ cls: 'vault-terminal-ansi-cell' });
    cell.createSpan({ text: label, cls: 'vault-terminal-ansi-label' });
    const picker = cell.createEl('input', { type: 'color', cls: 'vault-terminal-ansi-picker' });
    picker.value = (theme[key] as string | undefined) ?? '#000000';
    picker.addEventListener('change', async () => {
      const profiles = configManager.get().profiles ?? {};
      configManager.update({
        profiles: {
          ...profiles,
          [name]: { ...profiles[name], theme: { ...profiles[name]?.theme, [key]: picker.value } },
        },
      });
      await configManager.save();
    });
  }
}
