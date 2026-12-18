import { IBufferCell, Terminal } from '@xterm/xterm';

function buildSgrCodes(cell: IBufferCell): string[] {
  const codes: string[] = [];

  if (cell.isBold()) codes.push('1');
  if (cell.isDim()) codes.push('2');
  if (cell.isItalic()) codes.push('3');
  if (cell.isUnderline()) codes.push('4');

  if (cell.isFgPalette()) {
    const fg = cell.getFgColor();
    if (fg >= 0 && fg < 8) codes.push(String(30 + fg));
    else if (fg >= 8 && fg < 16) codes.push(String(90 + (fg - 8)));
    else if (fg >= 16) codes.push(`38;5;${fg}`);
  } else if (cell.isFgRGB()) {
    const fg = cell.getFgColor();
    const r = (fg >> 16) & 0xff;
    const g = (fg >> 8) & 0xff;
    const b = fg & 0xff;
    codes.push(`38;2;${r};${g};${b}`);
  }

  if (cell.isBgPalette()) {
    const bg = cell.getBgColor();
    if (bg >= 0 && bg < 8) codes.push(String(40 + bg));
    else if (bg >= 8 && bg < 16) codes.push(String(100 + (bg - 8)));
    else if (bg >= 16) codes.push(`48;5;${bg}`);
  } else if (cell.isBgRGB()) {
    const bg = cell.getBgColor();
    const r = (bg >> 16) & 0xff;
    const g = (bg >> 8) & 0xff;
    const b = bg & 0xff;
    codes.push(`48;2;${r};${g};${b}`);
  }

  return codes;
}

export function serializeTerminalRows(
  terminal: Terminal,
  startY: number,
  endY: number,
  startX = 0,
  endX?: number,
): string {
  const buf = terminal.buffer.active;
  const lines: string[] = [];
  const reusableCell = buf.getLine(startY)?.getCell(0);

  for (let y = startY; y <= endY; y++) {
    const line = buf.getLine(y);
    if (!line) {
      lines.push('');
      continue;
    }

    const rowStart = y === startY ? startX : 0;
    const rowEnd = y === endY && endX !== undefined ? Math.min(endX, line.length) : line.length;

    let out = '';
    let activeSgr = '';

    for (let x = rowStart; x < rowEnd; x++) {
      const cell = line.getCell(x, reusableCell);
      if (!cell) break;
      if (cell.getWidth() === 0) continue;

      const chars = cell.getChars() || ' ';
      const codes = buildSgrCodes(cell);
      const nextSgr = codes.join(';');

      if (nextSgr !== activeSgr) {
        if (nextSgr === '') {
          out += '\x1b[0m';
        } else if (activeSgr === '') {
          out += `\x1b[${nextSgr}m`;
        } else {
          out += `\x1b[0;${nextSgr}m`;
        }
        activeSgr = nextSgr;
      }

      out += chars;
    }

    if (activeSgr !== '') {
      out += '\x1b[0m';
    }

    const trailingResetRe = new RegExp(`(?:${String.fromCharCode(0x1b)}\\[[0-9;]*m)?\\s+$`);
    lines.push(out.replace(trailingResetRe, (m) => (m.startsWith('\x1b[') ? '\x1b[0m' : '')));
  }

  while (lines.length > 0 && lines[lines.length - 1] === '') {
    lines.pop();
  }

  return lines.join('\n');
}

export function serializeTerminalSelection(terminal: Terminal): string {
  const pos = terminal.getSelectionPosition();
  if (!pos) {
    return terminal.getSelection().replace(/\r\n/g, '\n').replace(/\n+$/, '');
  }

  let startX = pos.start.x;
  if (pos.start.y < pos.end.y && startX > 0) {
    const firstLine = terminal.buffer.active.getLine(pos.start.y);
    if (firstLine) {
      let onlyLeadingSpaces = true;
      for (let x = 0; x < startX; x++) {
        const ch = firstLine.getCell(x)?.getChars() ?? '';
        if (ch !== '' && ch !== ' ') {
          onlyLeadingSpaces = false;
          break;
        }
      }
      if (onlyLeadingSpaces) {
        startX = 0;
      }
    }
  }

  return serializeTerminalRows(terminal, pos.start.y, pos.end.y, startX, pos.end.x);
}

export function serializeRecentTerminalLines(terminal: Terminal, maxLines: number): string {
  const buf = terminal.buffer.active;
  let lastRow = Math.min(buf.length - 1, buf.baseY + buf.cursorY);
  while (lastRow > 0) {
    const line = buf.getLine(lastRow);
    if (line && line.translateToString(true).trim() !== '') break;
    lastRow--;
  }
  const firstRow = Math.max(0, lastRow - maxLines + 1);
  return serializeTerminalRows(terminal, firstRow, lastRow);
}
