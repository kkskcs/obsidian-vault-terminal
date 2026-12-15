import assert from 'node:assert/strict';
import test from 'node:test';
import { findMatches } from '../src/terminal/links';

test('findMatches detects standard, heading, and aliased wikilinks', () => {
  const matches = findMatches('See [[Note A]], [[Dir/Note B#Sec]], and [[Note C|Alias]].');
  assert.equal(matches.length, 3);
  assert.deepEqual(
    matches.map((m) => m.linktext),
    ['Note A', 'Dir/Note B#Sec', 'Note C|Alias'],
  );
});
