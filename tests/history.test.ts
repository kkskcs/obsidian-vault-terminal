import assert from 'node:assert/strict';
import test from 'node:test';
import { App } from 'obsidian';
import { ConfigManager } from '../src/config/configManager';
import {
  HistoryLineTracker,
  HistoryManager,
  parseHistoryMarkdown,
  serializeHistoryMarkdown,
  trimHistoryEntries,
} from '../src/terminal/history';

test('HistoryLineTracker handles printable chars, backspace, Ctrl+C, CSI sequences, and Enter', () => {
  const tracker = new HistoryLineTracker();
  assert.deepEqual(tracker.feed('ls -l'), []);
  assert.deepEqual(tracker.feed('a\x1b[A\r'), ['ls -la']);
  assert.deepEqual(tracker.feed('abc\x7fd\n'), ['abd']);
  assert.deepEqual(tracker.feed('oops\x03echo ok\r'), ['echo ok']);
});

test('parseHistoryMarkdown and serializeHistoryMarkdown roundtrip', () => {
  const entries = [
    { timestamp: '2026-12-16 00:10:00', command: 'git status' },
    { timestamp: '2026-12-16 00:11:00', command: 'npm test' },
  ];
  const md = serializeHistoryMarkdown(entries);
  assert.deepEqual(parseHistoryMarkdown(md), entries);
});

test('trimHistoryEntries keeps only the most recent maxEntries', () => {
  const entries = [
    { timestamp: '1', command: 'a' },
    { timestamp: '2', command: 'b' },
    { timestamp: '3', command: 'c' },
  ];
  assert.deepEqual(trimHistoryEntries(entries, 2), [
    { timestamp: '2', command: 'b' },
    { timestamp: '3', command: 'c' },
  ]);
});

function createMemoryApp() {
  const files = new Map<string, string>();
  const dirs = new Set<string>();
  return {
    files,
    app: {
      vault: {
        adapter: {
          exists: async (p: string) => files.has(p) || dirs.has(p),
          read: async (p: string) => files.get(p) ?? '',
          write: async (p: string, data: string) => {
            files.set(p, data);
          },
          mkdir: async (p: string) => {
            dirs.add(p);
          },
        },
      },
    } as unknown as App,
  };
}

test('HistoryManager persists in note mode with maxEntries trimming', async () => {
  const { app, files } = createMemoryApp();
  const config = new ConfigManager(app, {
    loadData: async () => ({
      history: { mode: 'note', note: '.vault-terminal/hist.md', maxEntries: 2 },
    }),
    saveData: async () => {},
  });
  await config.load();

  const manager = new HistoryManager(app, config);
  const now = new Date(2026, 11, 16, 10, 0, 0);
  await manager.record('cmd1', now);
  await manager.record('cmd2', now);
  await manager.record('cmd3', now);

  const saved = files.get('.vault-terminal/hist.md') ?? '';
  const parsed = parseHistoryMarkdown(saved);
  assert.deepEqual(parsed.map((e) => e.command), ['cmd2', 'cmd3']);

  const loaded = await manager.loadEntries(now);
  assert.deepEqual(loaded.map((e) => e.command), ['cmd3', 'cmd2']);
});

test('HistoryManager persists in daily mode by YYYY-MM-DD.md', async () => {
  const { app, files } = createMemoryApp();
  const config = new ConfigManager(app, {
    loadData: async () => ({
      history: { mode: 'daily', folder: '.vault-terminal/history' },
    }),
    saveData: async () => {},
  });
  await config.load();

  const manager = new HistoryManager(app, config);
  const day = new Date(2026, 11, 16, 9, 30, 0);
  await manager.record('echo hi', day);

  assert.ok(files.has('.vault-terminal/history/2026-12-16.md'));
});
