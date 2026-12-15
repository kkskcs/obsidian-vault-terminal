import { App } from 'obsidian';
import type { SnippetDef } from './configManager';
import { getVaultNewLinkFormat } from '../utils/obsidianInternals';

export function buildWikilinkRuleTemplate(format: 'shortest' | 'relative' | 'absolute'): string {
  if (format === 'relative') {
    return [
      'When referencing vault notes, output Obsidian wikilinks using relative paths: [[path/to/Note Name]].',
      'Use [[path/to/Note Name#Heading]] for section links and [[path/to/Note Name|Alias]] for aliases.',
    ].join('\n');
  }
  if (format === 'absolute') {
    return [
      'When referencing vault notes, output Obsidian wikilinks using vault-root paths: [[folder/Note Name]].',
      'Use [[folder/Note Name#Heading]] for section links and [[folder/Note Name|Alias]] for aliases.',
    ].join('\n');
  }
  return [
    'When referencing vault notes, output Obsidian wikilinks using the shortest note name: [[Note Name]].',
    'Use [[Note Name#Heading]] for section links and [[Note Name|Alias]] for aliases.',
  ].join('\n');
}

export function getBuiltinSnippets(app: App): SnippetDef[] {
  const format = getVaultNewLinkFormat(app);
  return [
    {
      id: 'wikilink-rule',
      label: 'Wikilink Rule',
      group: 'Built-in',
      description: 'Ask AI tools to output Obsidian wikilinks matching your vault link format.',
      template: buildWikilinkRuleTemplate(format),
      builtin: true,
    },
  ];
}
