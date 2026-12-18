import { IBufferLine, IBufferRange, ILink, ILinkProvider, Terminal } from '@xterm/xterm';
import { App } from 'obsidian';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { ConfigManager } from '../config/configManager';
import { getTerminalCellSize, openPathInSystem } from '../utils/obsidianInternals';

const WIKILINK_RE = /\[\[[^\]]+\]\]/g;

interface MatchResult {
  raw: string;
  start: number;
  end: number;
  linktext: string;
}

export function buildCharToCol(line: IBufferLine): number[] {
  const charToCol: number[] = [];
  const cell = line.getCell(0);
  if (!cell) return charToCol;
  let col = 0;
  const len = line.length;
  while (col < len) {
    const c = line.getCell(col, cell);
    if (!c) break;
    const width = c.getWidth();
    if (width === 0) {
      col++;
      continue;
    }
    charToCol.push(col);
    col += width;
  }
  return charToCol;
}

export interface FilePathMatch {
  raw: string;
  start: number;
  end: number;
  resolvedPath: string;
}

const FILE_PATH_TOKEN_RE =
  /(?:https?:\/\/|obsidian:\/\/)\S+|(?:~\/|\/|[A-Za-z]:\\)[^\s"'<>|]+|(?:\.\.?\/)?[\w.@+-]+(?:\/[\w.@+-]+)+(?::\d+(?::\d+)?)?|[\w.@-]+\.[A-Za-z0-9]{1,8}(?::\d+(?::\d+)?)?/g;

export function findFilePathMatches(
  text: string,
  vaultRoot: string,
  existsFn: (p: string) => boolean = fs.existsSync,
  excludeRanges: Array<{ start: number; end: number }> = [],
): FilePathMatch[] {
  const results: FilePathMatch[] = [];
  const re = new RegExp(FILE_PATH_TOKEN_RE.source, 'g');
  let m: RegExpExecArray | null;

  while ((m = re.exec(text)) !== null) {
    const token = m[0];
    if (token.startsWith('http://') || token.startsWith('https://') || token.startsWith('obsidian://')) {
      continue;
    }

    const start = m.index;
    let end = start + token.length;
    if (excludeRanges.some((r) => start < r.end && end > r.start)) {
      continue;
    }

    const cleaned = token.replace(/[.,;:)\]}'"]+$/, '');
    if (!cleaned) continue;
    end = start + cleaned.length;

    const withoutLineCol = cleaned.replace(/:\d+(?::\d+)?$/, '');
    if (!withoutLineCol) continue;

    let resolvedPath: string;
    if (withoutLineCol.startsWith('~/')) {
      resolvedPath = path.join(os.homedir(), withoutLineCol.slice(2));
    } else if (path.isAbsolute(withoutLineCol)) {
      resolvedPath = withoutLineCol;
    } else {
      resolvedPath = path.resolve(vaultRoot, withoutLineCol);
    }

    if (existsFn(resolvedPath)) {
      results.push({ raw: cleaned, start, end, resolvedPath });
    }
  }

  return results;
}

export function findMatches(text: string): MatchResult[] {
  const results: MatchResult[] = [];
  const re = new RegExp(WIKILINK_RE.source, 'g');
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const end = m.index + m[0].length;
    results.push({ raw: m[0], start: m.index, end, linktext: m[0].slice(2, -2) });
  }
  return results;
}

class VaultLinkProvider implements ILinkProvider {
  private overlayEl: HTMLElement | null = null;

  constructor(
    private readonly terminal: Terminal,
    private readonly app: App,
    private readonly configManager: ConfigManager,
  ) {}

  provideLinks(bufferLineIndex: number, callback: (links: ILink[] | undefined) => void): void {
    const line = this.terminal.buffer.active.getLine(bufferLineIndex - 1);
    if (!line) {
      callback(undefined);
      return;
    }

    const text = line.translateToString(true);
    const charToCol = buildCharToCol(line);
    const toCol = (i: number) =>
      i < charToCol.length ? charToCol[i] : (charToCol[charToCol.length - 1] ?? 0) + 1;

    const links: ILink[] = [];
    const excludeRanges: Array<{ start: number; end: number }> = [];

    for (const match of findMatches(text)) {
      excludeRanges.push({ start: match.start, end: match.end });
      const range: IBufferRange = {
        start: { x: toCol(match.start) + 1, y: bufferLineIndex },
        end: { x: toCol(match.end - 1) + 1, y: bufferLineIndex },
      };
      const linktext = match.linktext;
      links.push({
        range,
        text: match.raw,
        decorations: { underline: false, pointerCursor: true },
        activate: (_e, _t) => {
          void this.app.workspace.openLinkText(linktext, '', false);
        },
        hover: () => this.showOverlay(range, bufferLineIndex),
        leave: () => this.hideOverlay(),
        dispose: () => this.hideOverlay(),
      });
    }

    const vaultRoot = this.configManager.getVaultRoot();
    for (const match of findFilePathMatches(text, vaultRoot, fs.existsSync, excludeRanges)) {
      const range: IBufferRange = {
        start: { x: toCol(match.start) + 1, y: bufferLineIndex },
        end: { x: toCol(match.end - 1) + 1, y: bufferLineIndex },
      };
      const resolvedPath = match.resolvedPath;
      links.push({
        range,
        text: match.raw,
        decorations: { underline: false, pointerCursor: true },
        activate: (_e, _t) => {
          void openPathInSystem(resolvedPath);
        },
        hover: () => this.showOverlay(range, bufferLineIndex),
        leave: () => this.hideOverlay(),
        dispose: () => this.hideOverlay(),
      });
    }

    callback(links.length > 0 ? links : undefined);
  }

  private showOverlay(range: IBufferRange, bufferLineIndex: number): void {
    this.hideOverlay();

    const screen = this.terminal.element?.querySelector('.xterm-screen') as HTMLElement | null;
    if (!screen) return;

    const { w, h } = getTerminalCellSize(this.terminal);
    const viewportY = this.terminal.buffer.active.viewportY;
    const screenY = (range.start.y - 1 - viewportY) * h;
    const screenX = (range.start.x - 1) * w;
    const width = (range.end.x - range.start.x + 1) * w;

    const el = screen.ownerDocument.createElement('div');
    el.className = 'xterm-hover vault-terminal-link-hover';
    el.style.left = `${screenX}px`;
    el.style.top = `${screenY}px`;
    el.style.width = `${width}px`;
    el.style.height = `${h}px`;
    screen.appendChild(el);
    this.overlayEl = el;
  }

  private hideOverlay(): void {
    this.overlayEl?.remove();
    this.overlayEl = null;
  }
}

export function registerLinkProvider(
  terminal: Terminal,
  app: App,
  configManager: ConfigManager,
): void {
  terminal.registerLinkProvider(new VaultLinkProvider(terminal, app, configManager));
}
