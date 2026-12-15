import assert from 'node:assert/strict';
import test from 'node:test';
import { Terminal } from '@xterm/xterm';
import { serializeRecentTerminalLines, serializeTerminalSelection } from '../src/terminal/serializeSelection';

interface MockCellSpec {
  ch: string;
  width?: number;
  bold?: boolean;
  underline?: boolean;
  fgPalette?: number;
  fgRgb?: number;
  bgPalette?: number;
}

function createMockTerminal(
  rows: MockCellSpec[][],
  selectionPos: { start: { x: number; y: number }; end: { x: number; y: number } },
): Terminal {
  return {
    getSelectionPosition: () => selectionPos,
    getSelection: () => '',
    buffer: {
      active: {
        length: rows.length,
        baseY: 0,
        cursorY: rows.length - 1,
        getLine: (y: number) => {
          const row = rows[y];
          if (!row) return undefined;
          return {
            length: row.length,
            translateToString: () => row.map((c) => c.ch || ' ').join('').trimEnd(),
            getCell: (x: number) => {
              const c = row[x];
              if (!c) return undefined;
              return {
                getWidth: () => c.width ?? 1,
                getChars: () => c.ch,
                isBold: () => Boolean(c.bold),
                isDim: () => false,
                isItalic: () => false,
                isUnderline: () => Boolean(c.underline),
                isFgPalette: () => c.fgPalette !== undefined,
                isFgRGB: () => c.fgRgb !== undefined,
                getFgColor: () => c.fgPalette ?? c.fgRgb ?? -1,
                isBgPalette: () => c.bgPalette !== undefined,
                isBgRGB: () => false,
                getBgColor: () => c.bgPalette ?? -1,
              };
            },
          };
        },
      },
    },
  } as unknown as Terminal;
}

test('serializeTerminalSelection preserves ANSI palette, bold, and RGB colors across lines', () => {
  const rows: MockCellSpec[][] = [
    [
      { ch: 'o' },
      { ch: 'k', bold: true, fgPalette: 2 },
      { ch: ' ' },
    ],
    [
      { ch: 'R', fgRgb: 0xff8040 },
      { ch: 'G', fgPalette: 9, underline: true },
    ],
  ];
  const term = createMockTerminal(rows, { start: { x: 0, y: 0 }, end: { x: 2, y: 1 } });
  const result = serializeTerminalSelection(term);
  assert.equal(result, 'o\x1b[1;32mk\x1b[0m\n\x1b[38;2;255;128;64mR\x1b[0;4;91mG\x1b[0m');
});

test('serializeTerminalSelection preserves leading indentation on multi-line selection', () => {
  const rows: MockCellSpec[][] = [
    [{ ch: '' }, { ch: ' ' }, { ch: 'a' }, { ch: '1' }],
    [{ ch: ' ' }, { ch: ' ' }, { ch: 'b' }, { ch: '2' }],
  ];
  const term = createMockTerminal(rows, { start: { x: 2, y: 0 }, end: { x: 4, y: 1 } });
  assert.equal(serializeTerminalSelection(term), '  a1\n  b2');
});

test('serializeRecentTerminalLines preserves leading spaces without CSI C escapes', () => {
  const rows: MockCellSpec[][] = [
    [{ ch: '' }, { ch: '' }, { ch: 'x', fgPalette: 6 }],
  ];
  const term = createMockTerminal(rows, { start: { x: 0, y: 0 }, end: { x: 3, y: 0 } });
  assert.equal(serializeRecentTerminalLines(term, 10), '  \x1b[36mx\x1b[0m');
});
