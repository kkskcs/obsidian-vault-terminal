import assert from 'node:assert/strict';
import test from 'node:test';
import * as os from 'node:os';
import * as path from 'node:path';
import { findFilePathMatches, findMatches } from '../src/terminal/links';

test('findMatches detects standard, heading, and aliased wikilinks', () => {
  const matches = findMatches('See [[Note A]], [[Dir/Note B#Sec]], and [[Note C|Alias]].');
  assert.equal(matches.length, 3);
  assert.deepEqual(
    matches.map((m) => m.linktext),
    ['Note A', 'Dir/Note B#Sec', 'Note C|Alias'],
  );
});

test('findFilePathMatches detects existing paths, strips :line:col, and skips URLs/wikilinks', () => {
  const vaultRoot = '/vault';
  const existing = new Set([
    '/vault/src/main.ts',
    '/tmp/out.png',
    path.join(os.homedir(), 'notes/todo.md'),
  ]);
  const text =
    'Open src/main.ts:42:10, /tmp/out.png, ~/notes/todo.md, https://example.com/a.png, [[src/main.ts]], and missing/file.ts';

  const matches = findFilePathMatches(
    text,
    vaultRoot,
    (p) => existing.has(p),
    [{ start: text.indexOf('[['), end: text.indexOf(']]') + 2 }],
  );

  assert.deepEqual(
    matches.map((m) => [m.raw, m.resolvedPath]),
    [
      ['src/main.ts:42:10', '/vault/src/main.ts'],
      ['/tmp/out.png', '/tmp/out.png'],
      ['~/notes/todo.md', path.join(os.homedir(), 'notes/todo.md')],
    ],
  );
});
