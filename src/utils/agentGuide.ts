export type WikilinkFormat = 'shortest' | 'relative' | 'absolute';

const LINK_EXAMPLE: Record<WikilinkFormat, { base: string; how: string }> = {
  shortest: { base: 'Note Name', how: 'the shortest note name' },
  relative: { base: 'path/to/Note Name', how: 'relative paths' },
  absolute: { base: 'folder/Note Name', how: 'vault-root paths' },
};

/**
 * Instruction block for the agent instruction file in the vault root (AGENTS.md, CLAUDE.md, ...).
 * Keep in sync with the snippet in README.md ("AI Agent Setup").
 */
export function buildAgentGuide(format: WikilinkFormat, configDir = '.obsidian'): string {
  const { base, how } = LINK_EXAMPLE[format];
  const cleanConfigDir = configDir.replace(/\/+$/, '');
  return [
    '# Vault Instructions',
    '',
    'This directory is an Obsidian Vault.',
    '',
    '## Note & File References',
    `- When referencing files inside the vault (notes, diagrams, PDFs, images), always use Obsidian wikilinks with ${how}, for example \`[[${base}]]\`, \`[[${base}#Heading]]\` or \`[[${base}|Alias]]\`.`,
    '- For files outside the vault, print clean file paths.',
    '',
    '## Editing Rules',
    `- Do not modify anything inside \`${cleanConfigDir}/\` unless explicitly asked.`,
    '- Preserve existing frontmatter, tags, and `[[wikilinks]]` when editing notes.',
    '- Keep note edits minimal and focused on the requested change.',
    '',
  ].join('\n');
}
