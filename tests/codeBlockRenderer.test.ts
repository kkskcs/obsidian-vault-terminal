import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildThemeCssVars,
  parseCodeBlockProfile,
  renderAnsiToHtml,
  stripAnsiAndCleanText,
} from '../src/terminal/codeBlockRenderer';

test('parseCodeBlockProfile extracts profile name from fence info line', () => {
  assert.equal(parseCodeBlockProfile('```vault-terminal profile=dracula'), 'dracula');
  assert.equal(parseCodeBlockProfile('```vault-terminal'), undefined);
});

test('renderAnsiToHtml converts ANSI codes to spans, expands CSI C, and escapes raw HTML', () => {
  const html = renderAnsiToHtml('\x1b[4C\x1b[31mred\x1b[0m <script>alert(1)</script>');
  assert.ok(html.startsWith('    <span'));
  assert.match(html, /ansi-red-fg/);
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('&lt;script&gt;'));
});

test('buildThemeCssVars maps theme colors and terminal typography options to CSS variables', () => {
  const vars = buildThemeCssVars(
    { background: '#111111', foreground: '#eeeeee', red: '#ff0000' },
    { matchObsidianBackground: true, fontFamily: '"JetBrains Mono", monospace', fontSize: 14, lineHeight: 1.3 },
  );
  assert.equal(vars['--vt-bg'], 'var(--background-primary)');
  assert.equal(vars['--vt-fg'], '#eeeeee');
  assert.equal(vars['--vt-ansi-red'], '#ff0000');
  assert.equal(vars['--vt-font-family'], '"JetBrains Mono", monospace');
  assert.equal(vars['--vt-font-size'], '14px');
  assert.equal(vars['--vt-line-height'], '1.3');
});

test('stripAnsiAndCleanText strips ANSI, dedents common margin, and collapses blank lines', () => {
  const input = '\n\n    \x1b[32mline 1\x1b[0m   \n      indented\n\n\n\n    line 2\n\n';
  assert.equal(stripAnsiAndCleanText(input), 'line 1\n  indented\n\nline 2');
});
