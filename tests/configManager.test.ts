import assert from 'node:assert/strict';
import test from 'node:test';
import { App } from 'obsidian';
import { buildWikilinkRuleTemplate } from '../src/config/builtinSnippets';
import {
  cloneProfile,
  ConfigManager,
  migrateLegacyConfig,
  normalizeToolbarEntries,
  PREDEFINED_PROFILES,
} from '../src/config/configManager';

test('cloneProfile returns an isolated copy of theme', () => {
  const original = PREDEFINED_PROFILES.basic;
  const copy = cloneProfile(original);
  copy.theme.background = '#000000';
  assert.notEqual(original.theme.background, '#000000');
});

test('ConfigManager load/save and getMachineId caching', async () => {
  let saved: unknown = null;
  const store = {
    loadData: async () => ({ defaultProfile: 'basic', env: { FOO: 'bar' } }),
    saveData: async (data: unknown) => {
      saved = data;
    },
  };
  const manager = new ConfigManager({ vault: { adapter: {} } } as unknown as App, store);
  await manager.load();
  assert.equal(manager.get().defaultProfile, 'basic');
  manager.update({ locale: 'en_US.UTF-8' });
  await manager.save();
  assert.equal((saved as { locale?: string }).locale, 'en_US.UTF-8');

  const id1 = manager.getMachineId();
  const id2 = manager.getMachineId();
  assert.equal(id1, id2);
  assert.ok(id1.length > 0);
});

test('buildWikilinkRuleTemplate formats shortest, relative, and absolute rules', () => {
  assert.match(buildWikilinkRuleTemplate('shortest'), /\[\[Note Name\]\]/);
  assert.match(buildWikilinkRuleTemplate('relative'), /\[\[path\/to\/Note Name\]\]/);
  assert.match(buildWikilinkRuleTemplate('absolute'), /\[\[folder\/Note Name\]\]/);
});

test('ConfigManager built-in and custom snippets', async () => {
  const store = {
    loadData: async () => ({
      snippets: [{ id: 'custom-1', label: 'Custom 1', template: 'hello' }],
    }),
    saveData: async () => {},
  };
  const app = { vault: { adapter: {}, config: { newLinkFormat: 'relative' } } } as unknown as App;
  const manager = new ConfigManager(app, store);
  await manager.load();

  const builtins = manager.getBuiltinSnippets();
  assert.equal(builtins.length, 1);
  assert.equal(builtins[0].id, 'wikilink-rule');
  assert.match(builtins[0].template, /\[\[path\/to\/Note Name\]\]/);

  assert.equal(manager.getAllSnippets().length, 2);
  assert.equal(manager.getSnippetById('custom-1')?.template, 'hello');
  assert.equal(manager.getSnippetById('wikilink-rule')?.builtin, true);
});

test('normalizeToolbarEntries normalizes strings, dividers, and clamps spacers', () => {
  const normalized = normalizeToolbarEntries([
    'claude-review',
    { type: 'divider' },
    { type: 'spacer', units: 20 },
    { type: 'spacer', units: 0 },
    { type: 'action', actionId: 'find-files' },
  ]);
  assert.deepEqual(normalized, [
    { type: 'action', actionId: 'claude-review' },
    { type: 'divider' },
    { type: 'spacer', units: 8 },
    { type: 'spacer', units: 1 },
    { type: 'action', actionId: 'find-files' },
  ]);
});

test('migrateLegacyConfig converts legacy actions and drops passthrough', () => {
  const migrated = migrateLegacyConfig({
    scriptFolder: '.scripts',
    actions: [
      { id: 'pass', label: 'Pass', mode: 'passthrough', action: 'addTerminalOutputToNote' },
      {
        id: 'tmpl',
        label: 'Template',
        mode: 'template',
        command: 'grep {q}',
        params: [{ name: 'q', placeholder: 'query' }],
      },
      {
        id: 'scr',
        label: 'Script',
        mode: 'script',
        script: 'run.sh',
        params: [{ name: 'target', useCurrentContext: true }],
      },
    ],
  });

  assert.equal(migrated.actions?.length, 2);
  assert.deepEqual(migrated.actions?.[0], {
    id: 'tmpl',
    label: 'Template',
    icon: undefined,
    variant: 'default',
    description: undefined,
    template: 'grep {q}',
    params: [{ key: 'q', type: 'prompt', placeholder: 'query' }],
    echo: true,
  });
  assert.equal(migrated.actions?.[1].template, '.scripts/run.sh "{target}"\n');
  assert.deepEqual(migrated.actions?.[1].params, [{ key: 'target', type: 'currentFilePath' }]);
});
