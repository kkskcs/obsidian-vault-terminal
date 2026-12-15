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

export function serializeTerminalSelection(terminal: Terminal): string {
  const pos = terminal.getSelectionPosition();
  if (!pos) {
    return terminal.getSelection().replace(/\r\n/g, '\n').replace(/\n+$/, '');
  }

  const buf = terminal.buffer.active;
  const lines: string[] = [];
  const reusableCell = buf.getLine(pos.start.y)?.getCell(0);

  for (let y = pos.start.y; y <= pos.end.y; y++) {
    const line = buf.getLine(y);
    if (!line) {
      lines.push('');
      continue;
    }

    const startCol = y === pos.start.y ? pos.start.x : 0;
    const endCol = y === pos.end.y ? Math.min(pos.end.x, line.length) : line.length;

    let out = '';
    let activeSgr = '';

    for (let x = startCol; x < endCol; x++) {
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

    lines.push(out.replace(/(?:\x1b\[[0-9;]*m)?\s+$/, (m) => (m.startsWith('\x1b[') ? '\x1b[0m' : '')));
  }

  while (lines.length > 0 && lines[lines.length - 1] === '') {
    lines.pop();
  }

  return lines.join('\n');
}
