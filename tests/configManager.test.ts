import assert from 'node:assert/strict';
import test from 'node:test';
import { App } from 'obsidian';
import {
  cloneProfile,
  ConfigManager,
  PREDEFINED_PROFILES,
} from '../src/config/configManager';
import { DEFAULT_PROFILE_NAME } from '../src/config/themeConstants';

test('cloneProfile returns an isolated copy of theme', () => {
  const original = PREDEFINED_PROFILES[DEFAULT_PROFILE_NAME];
  const copy = cloneProfile(original);
  copy.theme.background = '#000000';
  assert.notEqual(original.theme.background, '#000000');
});

test('ConfigManager load/save and getMachineId caching', async () => {
  let saved: unknown = null;
  const store = {
    loadData: async () => ({ defaultProfile: DEFAULT_PROFILE_NAME, env: { FOO: 'bar' } }),
    saveData: async (data: unknown) => {
      saved = data;
    },
  };
  const manager = new ConfigManager({ vault: { adapter: {} } } as unknown as App, store);
  await manager.load();
  assert.equal(manager.get().defaultProfile, DEFAULT_PROFILE_NAME);
  manager.update({ locale: 'en_US.UTF-8' });
  await manager.save();
  assert.equal((saved as { locale?: string }).locale, 'en_US.UTF-8');

  const id1 = manager.getMachineId();
  const id2 = manager.getMachineId();
  assert.equal(id1, id2);
  assert.ok(id1.length > 0);
});
