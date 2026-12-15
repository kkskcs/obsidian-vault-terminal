import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildThemeCssVars,
  parseCodeBlockProfile,
  renderAnsiToHtml,
} from '../src/terminal/codeBlockRenderer';

test('parseCodeBlockProfile extracts profile name from fence info line', () => {
  assert.equal(parseCodeBlockProfile('```vault-terminal profile=dracula'), 'dracula');
  assert.equal(parseCodeBlockProfile('```vault-terminal'), undefined);
});

test('renderAnsiToHtml converts ANSI codes to spans and escapes raw HTML', () => {
  const html = renderAnsiToHtml('\x1b[31mred\x1b[0m <script>alert(1)</script>');
  assert.match(html, /ansi-red-fg/);
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('&lt;script&gt;'));
});

test('buildThemeCssVars maps theme colors to CSS variables', () => {
  const vars = buildThemeCssVars({ background: '#111111', foreground: '#eeeeee', red: '#ff0000' });
  assert.equal(vars['--vt-bg'], '#111111');
  assert.equal(vars['--vt-fg'], '#eeeeee');
  assert.equal(vars['--vt-ansi-red'], '#ff0000');
});
