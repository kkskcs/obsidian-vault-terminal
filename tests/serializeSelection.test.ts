import assert from 'node:assert/strict';
import test from 'node:test';
import { Terminal } from '@xterm/xterm';
import { serializeTerminalSelection } from '../src/terminal/serializeSelection';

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
        getLine: (y: number) => {
          const row = rows[y];
          if (!row) return undefined;
          return {
            length: row.length,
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
