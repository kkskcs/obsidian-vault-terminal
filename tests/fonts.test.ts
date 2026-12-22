import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import test from 'node:test';
import {
  DOWNLOADABLE_FONTS,
  downloadFont,
  findDownloadableFontByFamily,
  formatTerminalFontFamily,
  isFontDownloaded,
  removeDownloadedFont,
  sanitizeFontFamilyList,
} from '../src/utils/fonts';

test('DOWNLOADABLE_FONTS catalog has unique ids, fontFamilies, and valid URLs', () => {
  const ids = new Set<string>();
  const families = new Set<string>();
  assert.equal(DOWNLOADABLE_FONTS.length, 20);
  for (const font of DOWNLOADABLE_FONTS) {
    assert.ok(!ids.has(font.id), `Duplicate font id: ${font.id}`);
    assert.ok(!families.has(font.fontFamily), `Duplicate fontFamily: ${font.fontFamily}`);
    ids.add(font.id);
    families.add(font.fontFamily);
    assert.ok(font.files.length >= 1 && font.files.length <= 2);
    for (const file of font.files) {
      assert.ok(file.url.startsWith('https://'));
    }
  }
  assert.ok(findDownloadableFontByFamily('JetBrainsMono Nerd Font Mono'));
  assert.ok(findDownloadableFontByFamily('D2Coding'));
  assert.ok(findDownloadableFontByFamily('Galmuri11'));
  assert.ok(findDownloadableFontByFamily('Iosevka Nerd Font Mono'));
  assert.ok(findDownloadableFontByFamily('Geist Mono'));
  assert.ok(findDownloadableFontByFamily('Noto Sans Mono'));
  assert.ok(findDownloadableFontByFamily('BIZ UDGothic'));
});

test('downloadFont, isFontDownloaded, and removeDownloadedFont manage local cache', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vt-fonts-'));
  const font = DOWNLOADABLE_FONTS[0];
  try {
    assert.equal(isFontDownloaded(tmpDir, font), false);
    await downloadFont(tmpDir, font, async () => new Uint8Array([1, 2, 3, 4]).buffer);
    assert.equal(isFontDownloaded(tmpDir, font), true);
    await removeDownloadedFont(tmpDir, font.id);
    assert.equal(isFontDownloaded(tmpDir, font), false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('sanitizeFontFamilyList strips empty tokens, Obsidian ?? sentinels, and unresolved var()', () => {
  assert.equal(
    sanitizeFontFamilyList(", , ui-monospace, 'SF Mono', , monospace"),
    "ui-monospace, 'SF Mono', monospace",
  );
  assert.equal(
    sanitizeFontFamilyList('"??", "??", ui-monospace, SFMono-Regular, "Cascadia Mono", Menlo, monospace'),
    'ui-monospace, SFMono-Regular, "Cascadia Mono", Menlo, monospace',
  );
  assert.equal(sanitizeFontFamilyList('"", \'\', var(--font-monospace-default)'), undefined);
});

test('formatTerminalFontFamily quotes multi-word fonts and applies fallback', () => {
  assert.equal(
    formatTerminalFontFamily('JetBrainsMono Nerd Font Mono', '??, ??, ui-monospace, monospace'),
    '"JetBrainsMono Nerd Font Mono", ui-monospace, monospace',
  );
  assert.equal(
    formatTerminalFontFamily('', '??, ??, ui-monospace, monospace'),
    'ui-monospace, monospace',
  );
  assert.equal(
    formatTerminalFontFamily('JetBrainsMono Nerd Font Mono', 'ui-monospace, monospace', 'D2Coding'),
    '"JetBrainsMono Nerd Font Mono", D2Coding, ui-monospace, monospace',
  );
  assert.equal(
    formatTerminalFontFamily('D2Coding', 'ui-monospace, monospace', 'D2Coding'),
    'D2Coding, ui-monospace, monospace',
  );
  assert.equal(
    formatTerminalFontFamily('', 'ui-monospace, Menlo, monospace', 'D2Coding'),
    'ui-monospace, Menlo, D2Coding, monospace',
  );
  assert.equal(
    formatTerminalFontFamily('', '', 'Nanum Gothic Coding'),
    '"Nanum Gothic Coding", monospace',
  );
});

test('downloadFont cleans up partial files on failure', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vt-fonts-fail-'));
  const font = DOWNLOADABLE_FONTS[0];
  let count = 0;
  try {
    await assert.rejects(
      () =>
        downloadFont(tmpDir, font, async () => {
          count++;
          if (count === 2) throw new Error('network error');
          return new Uint8Array([1, 2, 3]).buffer;
        }),
      /network error/,
    );
    assert.equal(isFontDownloaded(tmpDir, font), false);
    assert.equal(fs.existsSync(path.join(tmpDir, 'fonts', font.id)), false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
