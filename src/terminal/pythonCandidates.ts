import * as path from 'path';
import { LocaleSetting, resolveLocale } from '../config/configManager';

export interface PythonCandidateOptions {
  pythonPath?: string;
  envPython?: string;
  platform?: NodeJS.Platform;
}

export function resolvePythonCandidates(options: PythonCandidateOptions = {}): string[] {
  if (options.pythonPath) return [options.pythonPath];
  const envPython = options.envPython ?? process.env.VAULT_TERMINAL_PYTHON;
  if (envPython) return [envPython];

  const platform = options.platform ?? process.platform;
  if (platform === 'win32') {
    return ['python3', 'python', 'py'];
  }
  if (platform === 'darwin') {
    return ['python3', '/opt/homebrew/bin/python3', '/usr/local/bin/python3'];
  }
  return ['python3'];
}

export interface DetectShellOptions {
  shellOverride?: string;
  platform?: NodeJS.Platform;
  envShell?: string;
}

export function detectShellCommand(options: DetectShellOptions = {}): {
  shell: string;
  args: string[];
} {
  const platform = options.platform ?? process.platform;
  const shell =
    options.shellOverride ||
    (platform === 'win32' ? 'powershell' : (options.envShell ?? process.env.SHELL ?? '/bin/bash'));
  const shellName = path.basename(shell).toLowerCase();

  if (platform === 'win32') {
    if (
      shellName === 'powershell' ||
      shellName === 'powershell.exe' ||
      shellName === 'pwsh' ||
      shellName === 'pwsh.exe'
    ) {
      return { shell, args: ['-NoLogo'] };
    }
    return { shell, args: [] };
  }

  if (shellName === 'zsh' || shellName === 'bash') {
    return { shell, args: ['-il'] };
  }

  if (shellName === 'fish') {
    return { shell, args: ['--login'] };
  }

  return { shell, args: [] };
}

export function buildLocaleEnv(
  locale: LocaleSetting | undefined,
  appLocale: string,
  platform: NodeJS.Platform = process.platform,
): Record<string, string> {
  const resolved = resolveLocale(locale ?? 'system', appLocale);
  if (resolved) {
    return { LANG: resolved, LC_ALL: resolved };
  }
  if (platform === 'darwin') {
    return { LC_CTYPE: 'UTF-8' };
  }
  return {};
}
