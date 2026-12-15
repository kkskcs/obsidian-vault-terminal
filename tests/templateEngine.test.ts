import assert from 'node:assert/strict';
import test from 'node:test';
import { TemplateEngine } from '../src/actions/templateEngine';

test('TemplateEngine substitutes keys and replaces missing keys with empty string', () => {
  const engine = new TemplateEngine();
  assert.equal(
    engine.render('Hello {name}, {missing}!', { name: 'World' }),
    'Hello World, !',
  );
});

test('TemplateEngine supports repeated keys, hyphens, underscores, and leaves non-key braces', () => {
  const engine = new TemplateEngine();
  assert.equal(
    engine.render('{a-1} + {a_2} + {a-1} {not a key}', { 'a-1': 'X', a_2: 'Y' }),
    'X + Y + X {not a key}',
  );
});
