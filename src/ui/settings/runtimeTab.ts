import * as fs from 'fs';
import { Menu, Setting } from 'obsidian';
import { ConfigManager } from '../../config/configManager';
import type VaultTerminalPlugin from '../../main';
import { checkRuntimeStatus, RuntimeStatus } from '../../terminal/pythonRuntime';
import { RUNTIME_SETUP_URL } from '../links';
import { renderExternalLink } from './shared';

export interface RuntimeTabState {
  status: RuntimeStatus | null;
  loading: boolean;
  lastChecked: string | null;
}

export function renderRuntimeTab(
  container: HTMLElement,
  plugin: VaultTerminalPlugin,
  configManager: ConfigManager,
  state: RuntimeTabState,
  redisplay: () => void,
): void {
  container.createEl('h3', { text: 'Runtime' });

  const status = state.status;
  const summary = status
    ? status.available
      ? 'Ready'
      : 'Needs setup'
    : state.loading
      ? 'Checking...'
      : 'Not checked';

  const runtimeHeaderSetting = new Setting(container)
    .setName('Terminal runtime')
    .setDesc(
      `${summary}. Python backend used to start terminal sessions.${state.lastChecked ? ` Last checked: ${state.lastChecked}.` : ''}`,
    )
    .addButton((b) =>
      b.setButtonText('Check again').onClick(() => {
        void refreshRuntimeStatus(plugin, configManager, state, redisplay);
      }),
    );
  if (status && !status.available) {
    runtimeHeaderSetting.settingEl.addClass('vault-terminal-runtime-status-error');
  }

  const runtimeConfig = configManager.getMachineRuntime();
  const pythonPathDesc = [
    'Optional explicit Python executable path. Leave empty to auto-detect from the current environment.',
    status?.pythonPath ? `Current: ${status.pythonPath}` : undefined,
  ]
    .filter((line): line is string => Boolean(line))
    .join(' ');
  const pythonPathSetting = new Setting(container)
    .setName('Python path')
    .setDesc(pythonPathDesc)
    .addText((text) =>
      text
        .setPlaceholder(
          process.platform === 'win32' ? 'python3, python, or py' : 'python3 or /path/to/python3',
        )
        .setValue(runtimeConfig.pythonPath ?? '')
        .onChange(async (value) => {
          configManager.updateMachineRuntime({ pythonPath: value.trim() || undefined });
          await configManager.save();
        }),
    );
  pythonPathSetting.settingEl.addClass('vault-terminal-runtime-python-path');

  const defaultShell =
    process.platform === 'win32' ? 'powershell' : (process.env.SHELL ?? '/bin/bash');
  const zshPath = fs.existsSync('/bin/zsh') ? '/bin/zsh' : '/usr/bin/zsh';
  const shellPresets: [string, string][] =
    process.platform === 'win32'
      ? [
          [defaultShell, 'System default'],
          ['powershell', 'PowerShell'],
          ['pwsh', 'PowerShell 7'],
          ['cmd', 'Command Prompt'],
        ]
      : [
          [defaultShell, 'System default'],
          [zshPath, 'Zsh'],
          ['/bin/bash', 'Bash'],
        ];
  const currentShell = configManager.getShell() ?? '';
  const shellSetting = new Setting(container)
    .setName('Shell')
    .setDesc('Shell to use for terminal sessions. Leave empty for system default.');
  let shellInput: HTMLInputElement;
  shellSetting.addText((text) => {
    text
      .setPlaceholder(defaultShell)
      .setValue(currentShell)
      .onChange(async (value) => {
        configManager.setShell(value.trim() || undefined);
        await configManager.save();
      });
    shellInput = text.inputEl;
  });
  shellSetting.addExtraButton((b) => {
    b.setIcon('chevron-down').setTooltip('Presets');
    b.extraSettingsEl.addEventListener('click', (e: MouseEvent) => {
      const menu = new Menu();
      for (const [value, label] of shellPresets) {
        menu.addItem((item) =>
          item.setTitle(label).onClick(async () => {
            const resolved = label === 'System default' ? '' : value;
            shellInput.value = resolved;
            shellInput.dispatchEvent(new Event('input'));
            configManager.setShell(resolved || undefined);
            await configManager.save();
          }),
        );
      }
      menu.showAtMouseEvent(e);
    });
  });

  if (!status) {
    container.createEl('p', {
      text: state.loading
        ? 'Checking runtime status...'
        : 'Click Check again to inspect the runtime.',
      cls: 'vault-terminal-settings-empty',
    });
    if (!state.loading) {
      void refreshRuntimeStatus(plugin, configManager, state, redisplay);
    }
    return;
  }

  const rows: Array<[string, string]> = [
    ['Platform', `${status.platform}-${status.arch}`],
    ['Backend', status.backend],
    ['Python version', status.pythonVersion ?? '(not found)'],
    ['Message', status.message],
  ];
  for (const [name, value] of rows) {
    new Setting(container).setName(name).setDesc(value);
  }

  const setupGuideSetting = renderExternalLink(
    container,
    'Runtime setup guide',
    RUNTIME_SETUP_URL,
  );
  if (!status.available) {
    setupGuideSetting.settingEl.addClass('vault-terminal-runtime-status-error');
  }
}

async function refreshRuntimeStatus(
  plugin: VaultTerminalPlugin,
  configManager: ConfigManager,
  state: RuntimeTabState,
  redisplay: () => void,
): Promise<void> {
  state.loading = true;
  redisplay();
  try {
    state.status = await checkRuntimeStatus(plugin.getPluginDirectory(), {
      pythonPath: configManager.getMachineRuntime().pythonPath,
    });
    state.lastChecked = new Date().toLocaleTimeString();
  } catch (error) {
    console.error('Failed to check Vault Terminal runtime', error);
    state.status = {
      platform: process.platform,
      arch: process.arch,
      backend: process.platform === 'win32' ? 'winpty' : 'posix-pty',
      pythonPath: null,
      pythonVersion: null,
      available: false,
      message: 'Runtime check failed. See README.md and developer console.',
    };
  } finally {
    state.loading = false;
    redisplay();
  }
}
