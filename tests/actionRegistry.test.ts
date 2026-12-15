import assert from 'node:assert/strict';
import test from 'node:test';
import { App } from 'obsidian';
import { ActionRegistry } from '../src/actions/actionRegistry';
import { ActionDef, ConfigManager } from '../src/config/configManager';

function createMockApp() {
  const files: Record<string, string> = {
    'notes/active.md': '# Active Note\nBody',
    'notes/ref.md': 'Reference content',
  };
  return {
    vault: {
      config: { newLinkFormat: 'shortest' },
      getAbstractFileByPath: (p: string) => (files[p] !== undefined ? { path: p, extension: 'md' } : null),
      cachedRead: async (file: { path: string }) => files[file.path] ?? '',
      adapter: { read: async (p: string) => files[p] ?? '' },
    },
    workspace: {
      getActiveFile: () => ({ path: 'notes/active.md', extension: 'md' }),
      activeEditor: { editor: { getSelection: () => 'selected-snippet' } },
    },
  } as unknown as App;
}

test('ActionRegistry.resolveParams resolves all 8 param types', async () => {
  const app = createMockApp();
  const config = new ConfigManager(app, {
    loadData: async () => ({
      snippets: [{ id: 's1', label: 'S1', template: 'SNIPPET_TEXT' }],
    }),
    saveData: async () => {},
  });
  await config.load();

  const registry = new ActionRegistry(app, config);
  const resolved = await registry.resolveParams(
    [
      { key: 'snip', type: 'snippet', id: 's1' },
      { key: 'fp', type: 'filePath', path: 'notes/ref.md' },
      { key: 'fc', type: 'fileContent', path: 'notes/ref.md' },
      { key: 'cfp', type: 'currentFilePath' },
      { key: 'cfc', type: 'currentFileContent' },
      { key: 'sel', type: 'selectedText' },
      { key: 'txt', type: 'text', content: 'fixed' },
      { key: 'prm', type: 'prompt', placeholder: 'ask' },
    ],
    { prm: 'user-input' },
  );

  assert.deepEqual(resolved, {
    snip: 'SNIPPET_TEXT',
    fp: 'notes/ref.md',
    fc: 'Reference content',
    cfp: 'notes/active.md',
    cfc: '# Active Note\nBody',
    sel: 'selected-snippet',
    txt: 'fixed',
    prm: 'user-input',
  });
});

test('ActionRegistry.execute renders template and passes echo option', async () => {
  const app = createMockApp();
  const config = new ConfigManager(app, {
    loadData: async () => ({}),
    saveData: async () => {},
  });
  await config.load();

  const registry = new ActionRegistry(app, config);
  const action: ActionDef = {
    id: 'test-act',
    label: 'Test',
    template: 'echo "{sel}" # {missing}',
    params: [{ key: 'sel', type: 'selectedText' }],
    echo: true,
  };

  let sentText = '';
  let sentEcho: boolean | undefined;
  await registry.execute(action, (text, opts) => {
    sentText = text;
    sentEcho = opts?.echo;
  });

  assert.equal(sentText, 'echo "selected-snippet" # ');
  assert.equal(sentEcho, true);
});
