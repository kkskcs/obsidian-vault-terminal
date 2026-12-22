import * as fs from 'fs';
import { requestUrl } from 'obsidian';
import * as path from 'path';

export interface FontFaceFile {
  weight: string;
  filename: string;
  url: string;
}

export interface DownloadableFontDef {
  id: string;
  label: string;
  fontFamily: string;
  description: string;
  files: FontFaceFile[];
}

export const DOWNLOADABLE_FONTS: readonly DownloadableFontDef[] = [
  {
    id: 'jetbrains-mono-nf',
    label: 'JetBrains Mono Nerd Font',
    fontFamily: 'JetBrainsMono Nerd Font Mono',
    description: 'JetBrains Mono with Nerd Font icons and ligatures',
    files: [
      {
        weight: '400',
        filename: 'JetBrainsMonoNerdFontMono-Regular.ttf',
        url: 'https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.3.0/patched-fonts/JetBrainsMono/Ligatures/Regular/JetBrainsMonoNerdFontMono-Regular.ttf',
      },
      {
        weight: '700',
        filename: 'JetBrainsMonoNerdFontMono-Bold.ttf',
        url: 'https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.3.0/patched-fonts/JetBrainsMono/Ligatures/Bold/JetBrainsMonoNerdFontMono-Bold.ttf',
      },
    ],
  },
  {
    id: 'fira-code-nf',
    label: 'Fira Code Nerd Font',
    fontFamily: 'FiraCode Nerd Font Mono',
    description: 'Fira Code with Nerd Font icons',
    files: [
      {
        weight: '400',
        filename: 'FiraCodeNerdFontMono-Regular.ttf',
        url: 'https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.3.0/patched-fonts/FiraCode/Regular/FiraCodeNerdFontMono-Regular.ttf',
      },
      {
        weight: '700',
        filename: 'FiraCodeNerdFontMono-Bold.ttf',
        url: 'https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.3.0/patched-fonts/FiraCode/Bold/FiraCodeNerdFontMono-Bold.ttf',
      },
    ],
  },
  {
    id: 'cascadia-code-nf',
    label: 'CaskaydiaCove Nerd Font (Cascadia)',
    fontFamily: 'CaskaydiaCove Nerd Font Mono',
    description: 'Cascadia Code with Nerd Font icons',
    files: [
      {
        weight: '400',
        filename: 'CaskaydiaCoveNerdFontMono-Regular.ttf',
        url: 'https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.3.0/patched-fonts/CascadiaCode/Regular/CaskaydiaCoveNerdFontMono-Regular.ttf',
      },
      {
        weight: '700',
        filename: 'CaskaydiaCoveNerdFontMono-Bold.ttf',
        url: 'https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.3.0/patched-fonts/CascadiaCode/Bold/CaskaydiaCoveNerdFontMono-Bold.ttf',
      },
    ],
  },
  {
    id: 'meslo-lgs-nf',
    label: 'MesloLGS Nerd Font',
    fontFamily: 'MesloLGS Nerd Font Mono',
    description: 'MesloLGS with Nerd Font icons (Powerlevel10k / Starship)',
    files: [
      {
        weight: '400',
        filename: 'MesloLGSNerdFontMono-Regular.ttf',
        url: 'https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.3.0/patched-fonts/Meslo/S/Regular/MesloLGSNerdFontMono-Regular.ttf',
      },
      {
        weight: '700',
        filename: 'MesloLGSNerdFontMono-Bold.ttf',
        url: 'https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.3.0/patched-fonts/Meslo/S/Bold/MesloLGSNerdFontMono-Bold.ttf',
      },
    ],
  },
  {
    id: 'hack-nf',
    label: 'Hack Nerd Font',
    fontFamily: 'Hack Nerd Font Mono',
    description: 'Hack with Nerd Font icons',
    files: [
      {
        weight: '400',
        filename: 'HackNerdFontMono-Regular.ttf',
        url: 'https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.3.0/patched-fonts/Hack/Regular/HackNerdFontMono-Regular.ttf',
      },
      {
        weight: '700',
        filename: 'HackNerdFontMono-Bold.ttf',
        url: 'https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.3.0/patched-fonts/Hack/Bold/HackNerdFontMono-Bold.ttf',
      },
    ],
  },
  {
    id: 'ibm-plex-mono',
    label: 'IBM Plex Mono',
    fontFamily: 'IBM Plex Mono',
    description: 'IBM Plex Mono (Regular & Bold)',
    files: [
      {
        weight: '400',
        filename: 'IBMPlexMono-Regular.ttf',
        url: 'https://raw.githubusercontent.com/google/fonts/main/ofl/ibmplexmono/IBMPlexMono-Regular.ttf',
      },
      {
        weight: '700',
        filename: 'IBMPlexMono-Bold.ttf',
        url: 'https://raw.githubusercontent.com/google/fonts/main/ofl/ibmplexmono/IBMPlexMono-Bold.ttf',
      },
    ],
  },
  {
    id: 'nanum-gothic-coding',
    label: 'Nanum Gothic Coding (Korean)',
    fontFamily: 'Nanum Gothic Coding',
    description: 'Naver Nanum Gothic Coding for Korean & English',
    files: [
      {
        weight: '400',
        filename: 'NanumGothicCoding-Regular.ttf',
        url: 'https://raw.githubusercontent.com/google/fonts/main/ofl/nanumgothiccoding/NanumGothicCoding-Regular.ttf',
      },
      {
        weight: '700',
        filename: 'NanumGothicCoding-Bold.ttf',
        url: 'https://raw.githubusercontent.com/google/fonts/main/ofl/nanumgothiccoding/NanumGothicCoding-Bold.ttf',
      },
    ],
  },
  {
    id: 'd2coding',
    label: 'D2Coding (Korean)',
    fontFamily: 'D2Coding',
    description: 'NAVER D2Coding monospace for Korean & English',
    files: [
      {
        weight: '400',
        filename: 'D2Coding.woff',
        url: 'https://cdn.jsdelivr.net/gh/projectnoonnu/noonfonts_three@1.0/D2Coding.woff',
      },
    ],
  },
  {
    id: 'iosevka-nf',
    label: 'Iosevka Nerd Font',
    fontFamily: 'Iosevka Nerd Font Mono',
    description: 'Narrow monospace with Nerd Font icons',
    files: [
      {
        weight: '400',
        filename: 'IosevkaNerdFontMono-Regular.ttf',
        url: 'https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.3.0/patched-fonts/Iosevka/IosevkaNerdFontMono-Regular.ttf',
      },
      {
        weight: '700',
        filename: 'IosevkaNerdFontMono-Bold.ttf',
        url: 'https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.3.0/patched-fonts/Iosevka/IosevkaNerdFontMono-Bold.ttf',
      },
    ],
  },
  {
    id: 'victor-mono-nf',
    label: 'Victor Mono Nerd Font',
    fontFamily: 'VictorMono Nerd Font Mono',
    description: 'Crisp narrow monospace with Nerd Font icons',
    files: [
      {
        weight: '400',
        filename: 'VictorMonoNerdFontMono-Regular.ttf',
        url: 'https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.3.0/patched-fonts/VictorMono/Regular/VictorMonoNerdFontMono-Regular.ttf',
      },
      {
        weight: '700',
        filename: 'VictorMonoNerdFontMono-Bold.ttf',
        url: 'https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.3.0/patched-fonts/VictorMono/Bold/VictorMonoNerdFontMono-Bold.ttf',
      },
    ],
  },
  {
    id: 'geist-mono',
    label: 'Geist Mono',
    fontFamily: 'Geist Mono',
    description: 'Vercel Geist Mono developer font',
    files: [
      {
        weight: '400',
        filename: 'GeistMono-Regular.woff2',
        url: 'https://raw.githubusercontent.com/vercel/geist-font/main/packages/next/dist/fonts/geist-mono/GeistMono-Regular.woff2',
      },
      {
        weight: '700',
        filename: 'GeistMono-Bold.woff2',
        url: 'https://raw.githubusercontent.com/vercel/geist-font/main/packages/next/dist/fonts/geist-mono/GeistMono-Bold.woff2',
      },
    ],
  },
  {
    id: '3270-nf',
    label: '3270 Nerd Font (Retro)',
    fontFamily: '3270 Nerd Font Mono',
    description: 'IBM 3270 mainframe terminal font',
    files: [
      {
        weight: '400',
        filename: '3270NerdFontMono-Regular.ttf',
        url: 'https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.3.0/patched-fonts/3270/Regular/3270NerdFontMono-Regular.ttf',
      },
    ],
  },
  {
    id: 'terminess-nf',
    label: 'Terminess Nerd Font (Pixel)',
    fontFamily: 'Terminess Nerd Font Mono',
    description: 'Classic Terminus bitmap-style terminal font',
    files: [
      {
        weight: '400',
        filename: 'TerminessNerdFontMono-Regular.ttf',
        url: 'https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.3.0/patched-fonts/Terminus/TerminessNerdFontMono-Regular.ttf',
      },
      {
        weight: '700',
        filename: 'TerminessNerdFontMono-Bold.ttf',
        url: 'https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.3.0/patched-fonts/Terminus/TerminessNerdFontMono-Bold.ttf',
      },
    ],
  },
  {
    id: 'fantasque-sans-mono-nf',
    label: 'Fantasque Sans Mono NF',
    fontFamily: 'FantasqueSansM Nerd Font Mono',
    description: 'Playful curved monospace with Nerd Font icons',
    files: [
      {
        weight: '400',
        filename: 'FantasqueSansMNerdFontMono-Regular.ttf',
        url: 'https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.3.0/patched-fonts/FantasqueSansMono/Regular/FantasqueSansMNerdFontMono-Regular.ttf',
      },
      {
        weight: '700',
        filename: 'FantasqueSansMNerdFontMono-Bold.ttf',
        url: 'https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.3.0/patched-fonts/FantasqueSansMono/Bold/FantasqueSansMNerdFontMono-Bold.ttf',
      },
    ],
  },
  {
    id: 'galmuri11',
    label: 'Galmuri11 (Korean Pixel)',
    fontFamily: 'Galmuri11',
    description: 'Retro Korean pixel font (pairs well with Terminess / 3270)',
    files: [
      {
        weight: '400',
        filename: 'Galmuri11.woff2',
        url: 'https://raw.githubusercontent.com/quiple/galmuri/main/dist/Galmuri11.woff2',
      },
      {
        weight: '700',
        filename: 'Galmuri11-Bold.woff2',
        url: 'https://raw.githubusercontent.com/quiple/galmuri/main/dist/Galmuri11-Bold.woff2',
      },
    ],
  },
  {
    id: 'noto-sans-mono',
    label: 'Noto Sans Mono',
    fontFamily: 'Noto Sans Mono',
    description: 'Google Noto Sans Mono (Latin, Cyrillic, Greek, Vietnamese)',
    files: [
      {
        weight: '400 700',
        filename: 'NotoSansMono-Variable.ttf',
        url: 'https://raw.githubusercontent.com/google/fonts/main/ofl/notosansmono/NotoSansMono%5Bwdth%2Cwght%5D.ttf',
      },
    ],
  },
  {
    id: 'biz-udgothic',
    label: 'BIZ UDGothic (Japanese)',
    fontFamily: 'BIZ UDGothic',
    description: 'Morisawa BIZ UDGothic monospace for Japanese',
    files: [
      {
        weight: '400',
        filename: 'BIZUDGothic-Regular.ttf',
        url: 'https://raw.githubusercontent.com/google/fonts/main/ofl/bizudgothic/BIZUDGothic-Regular.ttf',
      },
      {
        weight: '700',
        filename: 'BIZUDGothic-Bold.ttf',
        url: 'https://raw.githubusercontent.com/google/fonts/main/ofl/bizudgothic/BIZUDGothic-Bold.ttf',
      },
    ],
  },
  {
    id: 'noto-sans-mono-cjk-sc',
    label: 'Noto Sans Mono CJK SC (Chinese)',
    fontFamily: 'Noto Sans Mono CJK SC',
    description: 'Simplified Chinese CJK monospace (~16 MB)',
    files: [
      {
        weight: '400',
        filename: 'NotoSansMonoCJKsc-Regular.otf',
        url: 'https://raw.githubusercontent.com/notofonts/noto-cjk/main/Sans/Mono/NotoSansMonoCJKsc-Regular.otf',
      },
    ],
  },
  {
    id: 'noto-sans-mono-cjk-tc',
    label: 'Noto Sans Mono CJK TC (Chinese)',
    fontFamily: 'Noto Sans Mono CJK TC',
    description: 'Traditional Chinese CJK monospace (~16 MB)',
    files: [
      {
        weight: '400',
        filename: 'NotoSansMonoCJKtc-Regular.otf',
        url: 'https://raw.githubusercontent.com/notofonts/noto-cjk/main/Sans/Mono/NotoSansMonoCJKtc-Regular.otf',
      },
    ],
  },
  {
    id: 'noto-sans-arabic',
    label: 'Noto Sans Arabic',
    fontFamily: 'Noto Sans Arabic',
    description: 'Google Noto Sans Arabic fallback font',
    files: [
      {
        weight: '400 700',
        filename: 'NotoSansArabic-Variable.ttf',
        url: 'https://raw.githubusercontent.com/google/fonts/main/ofl/notosansarabic/NotoSansArabic%5Bwdth%2Cwght%5D.ttf',
      },
    ],
  },
];

// Fonts are registered per document: a popout window has its own FontFaceSet.
const loadedFontIds = new Map<Document, Set<string>>();

function loadedIdsFor(doc: Document): Set<string> {
  for (const known of Array.from(loadedFontIds.keys())) {
    if (!known.defaultView) loadedFontIds.delete(known);
  }
  let ids = loadedFontIds.get(doc);
  if (!ids) {
    ids = new Set<string>();
    loadedFontIds.set(doc, ids);
  }
  return ids;
}

export function getFontsDir(pluginDir: string): string {
  return path.join(pluginDir, 'fonts');
}

export function getFontDir(pluginDir: string, fontId: string): string {
  return path.join(getFontsDir(pluginDir), fontId);
}

export function findDownloadableFontByFamily(
  fontFamily: string,
): DownloadableFontDef | undefined {
  return DOWNLOADABLE_FONTS.find((f) => f.fontFamily === fontFamily);
}

export function isFontDownloaded(pluginDir: string, font: DownloadableFontDef): boolean {
  if (!pluginDir) return false;
  const dir = getFontDir(pluginDir, font.id);
  return font.files.every((file) => fs.existsSync(path.join(dir, file.filename)));
}

async function defaultFetchBytes(url: string): Promise<ArrayBuffer> {
  const res = await requestUrl({ url });
  return res.arrayBuffer;
}

export async function downloadFont(
  pluginDir: string,
  font: DownloadableFontDef,
  fetchBytes: (url: string) => Promise<ArrayBuffer> = defaultFetchBytes,
): Promise<void> {
  const dir = getFontDir(pluginDir, font.id);
  await fs.promises.mkdir(dir, { recursive: true });
  try {
    for (const file of font.files) {
      const data = await fetchBytes(file.url);
      await fs.promises.writeFile(path.join(dir, file.filename), Buffer.from(data));
    }
  } catch (error) {
    await fs.promises.rm(dir, { recursive: true, force: true });
    throw error;
  }
}

export async function removeDownloadedFont(pluginDir: string, fontId: string): Promise<void> {
  for (const ids of loadedFontIds.values()) ids.delete(fontId);
  await fs.promises.rm(getFontDir(pluginDir, fontId), { recursive: true, force: true });
}

export async function ensureFontLoaded(
  pluginDir: string,
  fontFamily: string | undefined,
  doc: Document | undefined = typeof activeDocument !== 'undefined' ? activeDocument : undefined,
): Promise<boolean> {
  const win = doc?.defaultView;
  if (!fontFamily || !doc || !win || typeof win.FontFace === 'undefined') {
    return false;
  }
  const font = findDownloadableFontByFamily(fontFamily);
  if (!font || !isFontDownloaded(pluginDir, font)) {
    return false;
  }
  const loadedIds = loadedIdsFor(doc);
  if (loadedIds.has(font.id)) {
    return true;
  }

  const dir = getFontDir(pluginDir, font.id);
  const existingFaces = Array.from(
    doc.fonts as unknown as Iterable<{
      family: string;
      weight: string;
      status: string;
    }>,
  );
  for (const file of font.files) {
    const alreadyLoaded = existingFaces.some(
      (f) =>
        f.family.replace(/^["']|["']$/g, '') === font.fontFamily &&
        f.weight === file.weight &&
        f.status === 'loaded',
    );
    if (alreadyLoaded) continue;
    const buf = await fs.promises.readFile(path.join(dir, file.filename));
    const face = new win.FontFace(font.fontFamily, new Uint8Array(buf), {
      weight: file.weight,
      style: 'normal',
    });
    const loaded = await face.load();
    (doc.fonts as unknown as { add(f: FontFace): void }).add(loaded);
  }
  loadedIds.add(font.id);
  await doc.fonts.ready;
  return true;
}

export async function ensureFontsLoaded(
  pluginDir: string,
  fontFamilies: ReadonlyArray<string | undefined>,
  doc: Document | undefined = typeof activeDocument !== 'undefined' ? activeDocument : undefined,
): Promise<boolean> {
  let loadedAny = false;
  const seen = new Set<string>();
  for (const raw of fontFamilies) {
    const family = raw?.trim();
    if (!family || seen.has(family)) continue;
    seen.add(family);
    if (await ensureFontLoaded(pluginDir, family, doc)) {
      loadedAny = true;
    }
  }
  return loadedAny;
}

export function sanitizeFontFamilyList(raw: string): string | undefined {
  const tokens: string[] = [];
  for (const part of raw.split(',')) {
    const t = part.trim();
    if (!t) continue;
    if (/^"[^"\r\n]+"$/.test(t) || /^'[^'\r\n]+'$/.test(t)) {
      const inner = t.slice(1, -1).trim();
      if (inner && inner !== '??') {
        tokens.push(t);
      }
    } else if (/^[a-zA-Z0-9_-]+(?:\s+[a-zA-Z0-9_-]+)*$/.test(t)) {
      tokens.push(/\s/.test(t) ? `"${t}"` : t);
    }
  }
  return tokens.length > 0 ? tokens.join(', ') : undefined;
}

function quoteFontToken(name: string): string {
  const alreadyQuoted =
    (name.startsWith('"') && name.endsWith('"')) ||
    (name.startsWith("'") && name.endsWith("'"));
  return /\s/.test(name) && !alreadyQuoted ? `"${name}"` : name;
}

function insertBeforeTrailingMonospace(list: string, token: string): string {
  const parts = list.split(',').map((p) => p.trim()).filter(Boolean);
  const last = parts[parts.length - 1];
  if (last && last.toLowerCase() === 'monospace') {
    return [...parts.slice(0, -1), token, last].join(', ');
  }
  return [...parts, token, 'monospace'].join(', ');
}

export function formatTerminalFontFamily(
  fontFamily: string | undefined,
  obsidianFallback?: string,
  fallbackFontFamily?: string,
): string | undefined {
  const sanitizedFallback = sanitizeFontFamilyList(obsidianFallback ?? '');
  const primary = fontFamily?.trim() ?? '';
  const rawFallback = fallbackFontFamily?.trim() ?? '';
  const fallback = rawFallback && rawFallback !== primary ? rawFallback : '';
  const formattedFallback = fallback ? (fallback.includes(',') ? sanitizeFontFamilyList(fallback) : quoteFontToken(fallback)) : undefined;

  if (!primary) {
    if (!formattedFallback) return sanitizedFallback;
    return sanitizedFallback
      ? insertBeforeTrailingMonospace(sanitizedFallback, formattedFallback)
      : `${formattedFallback}, monospace`;
  }

  if (primary.includes(',')) {
    const sanitizedPrimary = sanitizeFontFamilyList(primary);
    if (!sanitizedPrimary) {
      return formattedFallback ? `${formattedFallback}, ${sanitizedFallback ?? 'monospace'}` : sanitizedFallback;
    }
    return formattedFallback ? insertBeforeTrailingMonospace(sanitizedPrimary, formattedFallback) : sanitizedPrimary;
  }

  const quotedPrimary = quoteFontToken(primary);
  const chain = [quotedPrimary, ...(formattedFallback ? [formattedFallback] : []), sanitizedFallback ?? 'monospace'];
  return chain.join(', ');
}

export function resolveObsidianMonospaceFont(): string | undefined {
  if (typeof activeDocument === 'undefined' || !activeDocument.body) {
    return undefined;
  }
  const raw = getComputedStyle(activeDocument.body).getPropertyValue('--font-monospace').trim();
  const sanitized = sanitizeFontFamilyList(raw);
  if (!sanitized) return undefined;
  if (typeof CSS !== 'undefined' && typeof CSS.supports === 'function') {
    if (!CSS.supports('font', `12px ${sanitized}`)) {
      return 'monospace';
    }
  }
  return sanitized;
}
