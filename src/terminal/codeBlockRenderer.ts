import { AnsiUp } from 'ansi_up';
import { MarkdownPostProcessorContext, Notice, setIcon, setTooltip } from 'obsidian';
import { ConfigManager, PREDEFINED_PROFILES, ProfileTheme } from '../config/configManager';
import { ANSI_PALETTE_KEYS, DEFAULT_FONT_SIZE, DEFAULT_LINE_HEIGHT, DEFAULT_PROFILE_NAME } from '../config/themeConstants';
import { formatTerminalFontFamily, resolveObsidianMonospaceFont } from '../utils/fonts';

export function parseCodeBlockProfile(infoLine: string): string | undefined {
  const match = infoLine.match(/profile=([^\s`]+)/);
  return match ? match[1] : undefined;
}

const ESC = String.fromCharCode(0x1b);
const BEL = String.fromCharCode(0x07);
const CSI_CURSOR_FORWARD_RE = new RegExp(`${ESC}\\[(\\d*)C`, 'g');
const OSC_RE = new RegExp(`${ESC}\\][^${BEL}${ESC}]*(?:${BEL}|${ESC}\\\\)`, 'g');
const CSI_RE = new RegExp(`${ESC}\\[[0-9;?]*[A-Za-z~]`, 'g');
const ESC_SINGLE_RE = new RegExp(`${ESC}[@-Z\\\\-_]`, 'g');

export function stripAnsiAndCleanText(source: string): string {
  const expanded = source.replace(CSI_CURSOR_FORWARD_RE, (_, n: string) =>
    ' '.repeat(Math.max(1, parseInt(n || '1', 10))),
  );
  const stripped = expanded
    .replace(OSC_RE, '')
    .replace(CSI_RE, '')
    .replace(ESC_SINGLE_RE, '');

  const lines = stripped.replace(/\r\n/g, '\n').split('\n').map((l) => l.trimEnd());
  while (lines.length > 0 && lines[0] === '') lines.shift();
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  if (lines.length === 0) return '';

  let minIndent = Infinity;
  for (const line of lines) {
    if (line.length === 0) continue;
    const match = line.match(/^ +/);
    const indent = match ? match[0].length : 0;
    if (indent < minIndent) minIndent = indent;
  }

  const dedented =
    minIndent > 0 && Number.isFinite(minIndent)
      ? lines.map((l) => (l.length >= minIndent ? l.slice(minIndent) : l))
      : lines;

  return dedented.join('\n').replace(/\n{3,}/g, '\n\n');
}

export function renderAnsiToHtml(source: string): string {
  const expanded = source.replace(CSI_CURSOR_FORWARD_RE, (_, n: string) =>
    ' '.repeat(Math.max(1, parseInt(n || '1', 10))),
  );
  const ansiUp = new AnsiUp();
  ansiUp.use_classes = true;
  ansiUp.escape_html = true;
  return ansiUp.ansi_to_html(expanded);
}

const CSS_VAR_MAP: Record<string, string> = {
  black: '--vt-ansi-black',
  red: '--vt-ansi-red',
  green: '--vt-ansi-green',
  yellow: '--vt-ansi-yellow',
  blue: '--vt-ansi-blue',
  magenta: '--vt-ansi-magenta',
  cyan: '--vt-ansi-cyan',
  white: '--vt-ansi-white',
  brightBlack: '--vt-ansi-bright-black',
  brightRed: '--vt-ansi-bright-red',
  brightGreen: '--vt-ansi-bright-green',
  brightYellow: '--vt-ansi-bright-yellow',
  brightBlue: '--vt-ansi-bright-blue',
  brightMagenta: '--vt-ansi-bright-magenta',
  brightCyan: '--vt-ansi-bright-cyan',
  brightWhite: '--vt-ansi-bright-white',
};

export interface CodeBlockStyleOptions {
  matchObsidianBackground?: boolean;
  fontFamily?: string;
  fontSize?: number;
  lineHeight?: number;
}

export function buildThemeCssVars(
  theme: ProfileTheme,
  options?: CodeBlockStyleOptions,
): Record<string, string> {
  const fallback = PREDEFINED_PROFILES[DEFAULT_PROFILE_NAME].theme;
  const vars: Record<string, string> = {
    '--vt-bg': options?.matchObsidianBackground
      ? 'var(--background-primary)'
      : (theme.background ?? fallback.background ?? '#1e1e1e'),
    '--vt-fg': theme.foreground ?? fallback.foreground ?? '#d4d4d4',
  };

  if (options?.fontFamily) {
    vars['--vt-font-family'] = options.fontFamily;
  }
  if (typeof options?.fontSize === 'number' && Number.isFinite(options.fontSize) && options.fontSize >= 6 && options.fontSize <= 72) {
    vars['--vt-font-size'] = `${options.fontSize}px`;
  }
  if (typeof options?.lineHeight === 'number' && Number.isFinite(options.lineHeight) && options.lineHeight >= 1.0 && options.lineHeight <= 3.0) {
    vars['--vt-line-height'] = String(options.lineHeight);
  }

  for (const key of ANSI_PALETTE_KEYS) {
    const cssVar = CSS_VAR_MAP[key];
    if (cssVar) {
      vars[cssVar] = theme[key] ?? fallback[key] ?? '#d4d4d4';
    }
  }

  return vars;
}

export function renderVaultTerminalCodeBlock(
  source: string,
  el: HTMLElement,
  ctx: MarkdownPostProcessorContext,
  configManager: ConfigManager,
): void {
  const section = ctx.getSectionInfo(el);
  const firstLine = section?.text.split('\n')[section.lineStart] ?? '';
  const requestedProfile = parseCodeBlockProfile(firstLine);
  const profileName = requestedProfile ?? configManager.get().defaultProfile ?? DEFAULT_PROFILE_NAME;
  const cfg = configManager.get();
  const profile =
    cfg.profiles?.[profileName] ??
    PREDEFINED_PROFILES[profileName] ??
    PREDEFINED_PROFILES[DEFAULT_PROFILE_NAME];

  const opts = cfg.terminalOptions ?? {};
  const fontFamily = formatTerminalFontFamily(opts.fontFamily, resolveObsidianMonospaceFont());
  const vars = buildThemeCssVars(profile.theme, {
    matchObsidianBackground: profile.matchObsidianBackground,
    fontFamily,
    fontSize: opts.fontSize ?? DEFAULT_FONT_SIZE,
    lineHeight: opts.lineHeight ?? DEFAULT_LINE_HEIGHT,
  });

  const wrap = el.createDiv({ cls: 'vault-terminal-codeblock-wrap' });
  const actions = wrap.createDiv({ cls: 'vault-terminal-codeblock-actions' });
  const toggleBtn = actions.createEl('button', { cls: 'vault-terminal-codeblock-btn' });
  const copyBtn = actions.createEl('button', { cls: 'vault-terminal-codeblock-btn' });

  const pre = wrap.createEl('pre', { cls: 'vault-terminal-codeblock' });
  const code = pre.createEl('code');
  const cleanText = stripAnsiAndCleanText(source);
  let isPlain = false;

  const applyView = () => {
    if (isPlain) {
      pre.addClass('is-plain');
      pre.removeClass('is-rendered');
      for (const k of Object.keys(vars)) pre.style.removeProperty(k);
      pre.setCssProps({
        'background-color': '',
        color: '',
        'font-family': '',
        'font-size': '',
        'line-height': '',
      });
      code.textContent = cleanText;
      toggleBtn.empty();
      setIcon(toggleBtn, 'terminal');
      setTooltip(toggleBtn, 'Original terminal view');
    } else {
      pre.removeClass('is-plain');
      pre.addClass('is-rendered');
      const props: Record<string, string> = {
        ...vars,
        'background-color': vars['--vt-bg'],
        color: vars['--vt-fg'],
      };
      if (vars['--vt-font-family']) props['font-family'] = vars['--vt-font-family'];
      if (vars['--vt-font-size']) props['font-size'] = vars['--vt-font-size'];
      if (vars['--vt-line-height']) props['line-height'] = vars['--vt-line-height'];
      pre.setCssProps(props);

      const parsed = new DOMParser().parseFromString(renderAnsiToHtml(source), 'text/html');
      code.replaceChildren(...Array.from(parsed.body.childNodes));
      toggleBtn.empty();
      setIcon(toggleBtn, 'align-left');
      setTooltip(toggleBtn, 'Plain text view');
    }
  };

  toggleBtn.addEventListener('click', (e) => {
    e.preventDefault();
    isPlain = !isPlain;
    applyView();
  });

  setIcon(copyBtn, 'copy');
  setTooltip(copyBtn, 'Copy clean text');
  copyBtn.addEventListener('click', (e) => {
    e.preventDefault();
    void navigator.clipboard.writeText(cleanText);
    new Notice('Copied to clipboard.');
  });

  applyView();
}
