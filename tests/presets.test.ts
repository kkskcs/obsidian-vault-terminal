import assert from 'node:assert/strict';
import test from 'node:test';
import { PREDEFINED_PROFILES } from '../src/config/configManager';
import { PRESET_DEFINITIONS } from '../src/config/presets';
import { ANSI_PALETTE_KEYS, DEFAULT_PROFILE_NAME } from '../src/config/themeConstants';

const HEX = /^#[0-9a-f]{6}$/;

test('every preset defines a full hex palette and credits its source', () => {
  const ids = Object.keys(PRESET_DEFINITIONS);
  assert.ok(ids.length >= 30);
  for (const id of ids) {
    const { theme, source } = PRESET_DEFINITIONS[id];
    for (const key of ['background', 'foreground', 'cursor', ...ANSI_PALETTE_KEYS] as const) {
      assert.match(theme[key as keyof typeof theme] ?? '', HEX, `${id}.${key}`);
    }
    assert.ok(source.project && source.url.startsWith('https://'), `${id} source`);
    assert.notEqual(source.license, 'see upstream', `${id} license`);
  }
});

test('default profile exists and macOS Terminal presets are not shipped', () => {
  assert.ok(PREDEFINED_PROFILES[DEFAULT_PROFILE_NAME]);
  for (const removed of ['homebrew', 'grass', 'novel', 'ocean', 'red-sands']) {
    assert.equal(PREDEFINED_PROFILES[removed], undefined, removed);
  }
});
