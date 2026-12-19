import assert from 'node:assert/strict';
import test from 'node:test';
(globalThis as { window?: unknown }).window ??= globalThis;
import {
  highlightWikilinksInText,
  parseCssColorToRgb,
  WikilinkStreamHighlighter,
} from '../src/terminal/wikilinkHighlighter';

test('parseCssColorToRgb parses rgb, rgba, and hex colors', () => {
  assert.deepEqual(parseCssColorToRgb('rgb(138, 180, 248)'), [138, 180, 248]);
  assert.deepEqual(parseCssColorToRgb('rgba(10, 20, 30, 0.8)'), [10, 20, 30]);
  assert.deepEqual(parseCssColorToRgb('#ff8040'), [255, 128, 64]);
  assert.deepEqual(parseCssColorToRgb('#abc'), [170, 187, 204]);
});

test('highlightWikilinksInText wraps wikilinks with ANSI underline and RGB color', () => {
  const out = highlightWikilinksInText('See [[Note A]] and [[Dir/Note B#Sec]].', [100, 150, 200]);
  assert.equal(
    out,
    'See \x1b[4;38;2;100;150;200m[[Note A]]\x1b[24;39m and \x1b[4;38;2;100;150;200m[[Dir/Note B#Sec]]\x1b[24;39m.',
  );
});

test('WikilinkStreamHighlighter buffers split wikilink chunks and flushes incomplete ones', async () => {
  const emitted: string[] = [];
  const hl = new WikilinkStreamHighlighter([10, 20, 30], (d) => emitted.push(d));

  hl.write('Open [');
  hl.write('[My Note');
  hl.write(']] now');
  assert.equal(emitted.join(''), 'Open \x1b[4;38;2;10;20;30m[[My Note]]\x1b[24;39m now');

  emitted.length = 0;
  hl.write('typing [[');
  assert.equal(emitted.join(''), 'typing ');
  await new Promise((r) => setTimeout(r, 35));
  assert.equal(emitted.join(''), 'typing [[');
  hl.dispose();
});

test('WikilinkStreamHighlighter passes output through unchanged when disabled', () => {
  const emitted: string[] = [];
  const hl = new WikilinkStreamHighlighter([10, 20, 30], (d) => emitted.push(d));
  hl.setEnabled(false);
  hl.write('See [[Note A]] here');
  assert.equal(emitted.join(''), 'See [[Note A]] here');
  hl.setEnabled(true);
  emitted.length = 0;
  hl.write('See [[Note A]] here');
  assert.match(emitted.join(''), /\x1b\[4;38;2;10;20;30m\[\[Note A\]\]/);
  hl.dispose();
});
