import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildLocaleEnv,
  detectShellCommand,
  resolvePythonCandidates,
} from '../src/terminal/pythonCandidates';

test('resolvePythonCandidates respects explicit pythonPath and envPython', () => {
  assert.deepEqual(resolvePythonCandidates({ pythonPath: '/custom/py', envPython: '/env/py' }), [
    '/custom/py',
  ]);
  assert.deepEqual(resolvePythonCandidates({ envPython: '/env/py' }), ['/env/py']);
});

test('resolvePythonCandidates returns platform-specific defaults', () => {
  assert.deepEqual(resolvePythonCandidates({ platform: 'win32', envPython: '' }), [
    'python3',
    'python',
    'py',
  ]);
  assert.deepEqual(resolvePythonCandidates({ platform: 'darwin', envPython: '' }), [
    'python3',
    '/opt/homebrew/bin/python3',
    '/usr/local/bin/python3',
  ]);
  assert.deepEqual(resolvePythonCandidates({ platform: 'linux', envPython: '' }), ['python3']);
});

test('detectShellCommand adds -NoLogo for powershell without .exe on Windows', () => {
  assert.deepEqual(detectShellCommand({ platform: 'win32' }), {
    shell: 'powershell',
    args: ['-NoLogo'],
  });
  assert.deepEqual(detectShellCommand({ platform: 'win32', shellOverride: 'pwsh.exe' }), {
    shell: 'pwsh.exe',
    args: ['-NoLogo'],
  });
  assert.deepEqual(detectShellCommand({ platform: 'win32', shellOverride: 'cmd.exe' }), {
    shell: 'cmd.exe',
    args: [],
  });
});

test('detectShellCommand adds login flags for POSIX shells', () => {
  assert.deepEqual(detectShellCommand({ platform: 'darwin', envShell: '/bin/zsh' }), {
    shell: '/bin/zsh',
    args: ['-il'],
  });
  assert.deepEqual(detectShellCommand({ platform: 'linux', shellOverride: '/usr/bin/fish' }), {
    shell: '/usr/bin/fish',
    args: ['--login'],
  });
});

test('buildLocaleEnv only sets LC_CTYPE=UTF-8 on darwin when system', () => {
  assert.deepEqual(buildLocaleEnv('system', 'en', 'darwin'), { LC_CTYPE: 'UTF-8' });
  assert.deepEqual(buildLocaleEnv('system', 'en', 'linux'), {});
  assert.deepEqual(buildLocaleEnv('system', 'en', 'win32'), {});
  assert.deepEqual(buildLocaleEnv('app', 'ko', 'linux'), {
    LANG: 'ko_KR.UTF-8',
    LC_ALL: 'ko_KR.UTF-8',
  });
});
