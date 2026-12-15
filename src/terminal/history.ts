import { App } from 'obsidian';
import * as path from 'path';
import { ConfigManager } from '../config/configManager';

export interface HistoryEntry {
  timestamp: string;
  command: string;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatHistoryDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function formatHistoryTimestamp(date: Date): string {
  return `${formatHistoryDate(date)} ${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
}

export function formatHistoryEntry(entry: HistoryEntry): string {
  return `## ${entry.timestamp}\n\`\`\`bash\n${entry.command}\n\`\`\``;
}

export function parseHistoryMarkdown(content: string): HistoryEntry[] {
  const entries: HistoryEntry[] = [];
  const re = /^##\s+([^\n]+)\n```(?:bash)?\n([\s\S]*?)\n```/gm;
  let match: RegExpExecArray | null;
  while ((match = re.exec(content)) !== null) {
    const timestamp = match[1].trim();
    const command = match[2];
    if (timestamp && command.trim()) {
      entries.push({ timestamp, command });
    }
  }
  return entries;
}

export function serializeHistoryMarkdown(entries: HistoryEntry[]): string {
  if (entries.length === 0) return '';
  return entries.map(formatHistoryEntry).join('\n\n') + '\n';
}

export function trimHistoryEntries(entries: HistoryEntry[], maxEntries?: number): HistoryEntry[] {
  if (typeof maxEntries === 'number' && Number.isInteger(maxEntries) && maxEntries > 0) {
    if (entries.length > maxEntries) {
      return entries.slice(entries.length - maxEntries);
    }
  }
  return entries;
}

export class HistoryLineTracker {
  private buffer = '';

  feed(data: string): string[] {
    const commands: string[] = [];
    let i = 0;

    while (i < data.length) {
      const ch = data[i];

      // Skip ANSI CSI (\x1b[...) or SS3 (\x1bO...) escape sequences
      if (ch === '\x1b') {
        if (data[i + 1] === '[') {
          i += 2;
          while (i < data.length && !/[A-Za-z~]/.test(data[i])) i++;
          i++;
          continue;
        }
        if (data[i + 1] === 'O') {
          i += 3;
          continue;
        }
        i++;
        continue;
      }

      if (ch === '\x03' || ch === '\x15') {
        // Ctrl+C or Ctrl+U clears current line buffer
        this.buffer = '';
        i++;
        continue;
      }

      if (ch === '\x7f' || ch === '\b') {
        this.buffer = this.buffer.slice(0, -1);
        i++;
        continue;
      }

      if (ch === '\r' || ch === '\n') {
        const trimmed = this.buffer.trim();
        if (trimmed) {
          commands.push(trimmed);
        }
        this.buffer = '';
        i++;
        continue;
      }

      if (ch.charCodeAt(0) >= 32 || ch === '\t') {
        this.buffer += ch;
      }
      i++;
    }

    return commands;
  }
}

export class HistoryManager {
  private entries: HistoryEntry[] = [];

  constructor(
    private readonly app: App,
    private readonly configManager: ConfigManager,
  ) {}

  async record(command: string, now = new Date()): Promise<void> {
    const trimmed = command.trim();
    if (!trimmed) return;
    if (this.entries.length > 0 && this.entries[this.entries.length - 1].command === trimmed) {
      return;
    }

    const entry: HistoryEntry = {
      timestamp: formatHistoryTimestamp(now),
      command: trimmed,
    };

    const cfg = this.configManager.get().history ?? { mode: 'none' };
    const maxEntries = cfg.maxEntries ?? 1000;
    this.entries = trimHistoryEntries([...this.entries, entry], maxEntries);

    if (cfg.mode === 'none') return;

    const targetPath = this.resolveTargetPath(now);
    if (!targetPath) return;

    try {
      await this.ensureParentDir(targetPath);
      const adapter = this.app.vault.adapter;
      const existing = (await adapter.exists(targetPath)) ? await adapter.read(targetPath) : '';
      const parsed = parseHistoryMarkdown(existing);
      const next =
        cfg.mode === 'note'
          ? trimHistoryEntries([...parsed, entry], maxEntries)
          : [...parsed, entry];
      await adapter.write(targetPath, serializeHistoryMarkdown(next));
    } catch (error) {
      console.warn('Vault Terminal: Failed to persist history entry.', error);
    }
  }

  async loadEntries(now = new Date()): Promise<HistoryEntry[]> {
    const cfg = this.configManager.get().history ?? { mode: 'none' };
    let persisted: HistoryEntry[] = [];

    if (cfg.mode !== 'none') {
      const targetPath = this.resolveTargetPath(now);
      if (targetPath) {
        try {
          const adapter = this.app.vault.adapter;
          if (await adapter.exists(targetPath)) {
            persisted = parseHistoryMarkdown(await adapter.read(targetPath));
          }
        } catch {
          persisted = [];
        }
      }
    }

    const seen = new Set<string>();
    const merged: HistoryEntry[] = [];
    for (const entry of [...persisted, ...this.entries]) {
      const key = `${entry.timestamp}\0${entry.command}`;
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(entry);
      }
    }

    return merged.reverse();
  }

  private resolveTargetPath(now: Date): string | null {
    const cfg = this.configManager.get().history ?? { mode: 'none' };
    if (cfg.mode === 'note') {
      const raw = (cfg.note || cfg.folder || '.vault-terminal/history.md').trim();
      if (!raw) return null;
      return raw.endsWith('.md') ? raw : `${raw}.md`;
    }
    if (cfg.mode === 'daily') {
      const folder = (cfg.folder || '.vault-terminal/history').trim().replace(/\/+$/, '');
      if (!folder) return null;
      return `${folder}/${formatHistoryDate(now)}.md`;
    }
    return null;
  }

  private async ensureParentDir(filePath: string): Promise<void> {
    const dir = path.posix.dirname(filePath.replace(/\\/g, '/'));
    if (!dir || dir === '.') return;
    const adapter = this.app.vault.adapter;
    if (!(await adapter.exists(dir))) {
      await adapter.mkdir(dir);
    }
  }
}
