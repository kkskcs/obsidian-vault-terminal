import { AnsiUp } from 'ansi_up';
import { MarkdownPostProcessorContext } from 'obsidian';
import { ConfigManager, PREDEFINED_PROFILES, ProfileTheme } from '../config/configManager';
import { ANSI_PALETTE_KEYS, DEFAULT_PROFILE_NAME } from '../config/themeConstants';
import { formatTerminalFontFamily, resolveObsidianMonospaceFont } from '../utils/fonts';

export function parseCodeBlockProfile(infoLine: string): string | undefined {
  const match = infoLine.match(/profile=([^\s`]+)/);
  return match ? match[1] : undefined;
}

export function renderAnsiToHtml(source: string): string {
  const expanded = source.replace(/\x1b\[(\d*)C/g, (_, n: string) =>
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
  const fallback = PREDEFINED_PROFILES.basic.theme;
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
    PREDEFINED_PROFILES.basic;

  const opts = cfg.terminalOptions ?? {};
  const fontFamily = formatTerminalFontFamily(opts.fontFamily, resolveObsidianMonospaceFont());

  const pre = el.createEl('pre', { cls: 'vault-terminal-codeblock' });
  const vars = buildThemeCssVars(profile.theme, {
    matchObsidianBackground: profile.matchObsidianBackground,
    fontFamily,
    fontSize: opts.fontSize,
    lineHeight: opts.lineHeight,
  });
  for (const [k, v] of Object.entries(vars)) {
    pre.style.setProperty(k, v);
  }
  pre.style.backgroundColor = vars['--vt-bg'];
  pre.style.color = vars['--vt-fg'];
  pre.style.whiteSpace = 'pre';
  if (vars['--vt-font-family']) pre.style.fontFamily = vars['--vt-font-family'];
  if (vars['--vt-font-size']) pre.style.fontSize = vars['--vt-font-size'];
  if (vars['--vt-line-height']) pre.style.lineHeight = vars['--vt-line-height'];

  const code = pre.createEl('code');
  code.style.color = 'inherit';
  code.style.backgroundColor = 'transparent';
  code.style.fontFamily = 'inherit';
  code.style.fontSize = 'inherit';
  code.style.lineHeight = 'inherit';
  code.style.whiteSpace = 'pre';
  code.style.padding = '0';
  code.innerHTML = renderAnsiToHtml(source);
}
