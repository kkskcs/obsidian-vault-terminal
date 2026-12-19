import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { buildAgentGuide } from '../src/utils/agentGuide';

test('buildAgentGuide adapts the wikilink example to the vault link format', () => {
  assert.match(buildAgentGuide('shortest', '.obsidian'), /shortest note name, for example `\[\[Note Name\]\]`/);
  assert.match(buildAgentGuide('relative', '.obsidian'), /relative paths, for example `\[\[path\/to\/Note Name\]\]`/);
  assert.match(buildAgentGuide('absolute', '.obsidian'), /vault-root paths, for example `\[\[folder\/Note Name\]\]`/);
  assert.match(buildAgentGuide('shortest', '.obsidian'), /\[\[Note Name#Heading\]\]/);
  assert.match(buildAgentGuide('shortest', '.obsidian'), /\.obsidian\//);
});

test('README snippet matches the copied guide apart from the link example line', () => {
  const readme = readFileSync(path.resolve(process.cwd(), 'README.md'), 'utf8');
  const block = readme.match(/```markdown\n(# Vault Instructions[\s\S]*?)```/)?.[1];
  assert.ok(block, 'README is missing the AGENTS.md snippet');
  const withoutLinkLine = (text: string) =>
    text.split('\n').filter((line) => !line.includes('always use Obsidian wikilinks')).join('\n');
  assert.equal(withoutLinkLine(block), withoutLinkLine(buildAgentGuide('shortest', '.obsidian')));
});
