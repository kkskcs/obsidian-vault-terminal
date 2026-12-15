import assert from 'node:assert/strict';
import test from 'node:test';
import { parseObsidianUriFilePath, shellEscape } from '../src/terminal/shellEscape';

test('shellEscape escapes POSIX paths with spaces and special chars', () => {
  assert.equal(shellEscape('/Users/a/my note (1).md', { platform: 'darwin' }), '/Users/a/my\\ note\\ \\(1\\).md');
  assert.equal(shellEscape('/home/user/plain.md', { platform: 'linux' }), '/home/user/plain.md');
});

test('shellEscape escapes PowerShell paths with single quotes', () => {
  assert.equal(
    shellEscape("C:\\Users\\kks\\O'Brien\\note.md", { platform: 'win32', shell: 'powershell' }),
    "'C:\\Users\\kks\\O''Brien\\note.md'",
  );
  assert.equal(
    shellEscape('C:\\vault\\file.md', { platform: 'win32', shell: 'pwsh.exe' }),
    "'C:\\vault\\file.md'",
  );
});

test('shellEscape escapes cmd.exe paths without bogus backslash-quote', () => {
  assert.equal(
    shellEscape('C:\\vault\\my note.md', { platform: 'win32', shell: 'cmd.exe' }),
    '"C:\\vault\\my note.md"',
  );
  assert.equal(
    shellEscape('C:\\vault\\plain.md', { platform: 'win32', shell: 'cmd' }),
    'C:\\vault\\plain.md',
  );
});

test('shellEscape uses POSIX escaping for Git Bash on Windows', () => {
  assert.equal(
    shellEscape('/c/vault/my note.md', { platform: 'win32', shell: 'C:\\Program Files\\Git\\bin\\bash.exe' }),
    '/c/vault/my\\ note.md',
  );
});

test('parseObsidianUriFilePath handles percent signs and Windows separators', () => {
  assert.equal(
    parseObsidianUriFilePath('obsidian://open?vault=v&file=dir%2F100%25%20done.md', '/vault', 'darwin'),
    '/vault/dir/100% done.md',
  );
  assert.equal(
    parseObsidianUriFilePath('obsidian://open?vault=v&file=dir%2Fnote.md', 'C:\\vault', 'win32'),
    'C:\\vault\\dir\\note.md',
  );
  assert.equal(parseObsidianUriFilePath('https://example.com', '/vault', 'darwin'), null);
});
