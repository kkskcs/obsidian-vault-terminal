import * as path from 'path';

export interface ShellEscapeOptions {
  platform?: NodeJS.Platform;
  shell?: string;
}

const POSIX_SHELLS = new Set(['bash', 'sh', 'zsh', 'fish', 'bash.exe', 'sh.exe', 'zsh.exe']);

export function shellEscape(filePath: string, options: ShellEscapeOptions = {}): string {
  const platform = options.platform ?? process.platform;
  if (platform === 'win32') {
    const shellName = path.win32.basename(options.shell ?? 'powershell').toLowerCase();
    if (POSIX_SHELLS.has(shellName)) {
      return escapePosix(filePath);
    }
    if (shellName === 'cmd' || shellName === 'cmd.exe') {
      if (!/[ \t&|<>^()%!"]/.test(filePath)) {
        return filePath;
      }
      return `"${filePath.replace(/"/g, '""')}"`;
    }
    // PowerShell / pwsh default
    return `'${filePath.replace(/'/g, "''")}'`;
  }
  return escapePosix(filePath);
}

function escapePosix(filePath: string): string {
  return filePath.replace(/([ \\'"$`!#&*?|(){}<>[\];])/g, '\\$1');
}

export function parseObsidianUriFilePath(
  uri: string,
  vaultRoot: string,
  platform: NodeJS.Platform = process.platform,
): string | null {
  try {
    const parsed = new URL(uri);
    if (parsed.protocol !== 'obsidian:') {
      return null;
    }
    const file = parsed.searchParams.get('file');
    if (!file) {
      return null;
    }
    const segments = file.split('/').filter(Boolean);
    const joiner = platform === 'win32' ? path.win32 : path.posix;
    return joiner.join(vaultRoot, ...segments).normalize('NFC');
  } catch {
    return null;
  }
}
