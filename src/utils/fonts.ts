import * as fs from 'fs';
import { requestUrl } from 'obsidian';
import * as path from 'path';

export interface FontFaceFile {
  weight: '400' | '700';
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

export function formatTerminalFontFamily(
  fontFamily: string | undefined,
  obsidianFallback?: string,
): string | undefined {
  const sanitizedFallback = sanitizeFontFamilyList(obsidianFallback ?? '');
  const trimmed = fontFamily?.trim() ?? '';
  if (!trimmed) {
    return sanitizedFallback;
  }
  if (trimmed.includes(',')) {
    return sanitizeFontFamilyList(trimmed);
  }
  const alreadyQuoted =
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"));
  const quoted = /\s/.test(trimmed) && !alreadyQuoted ? `"${trimmed}"` : trimmed;
  return `${quoted}, ${sanitizedFallback ?? 'monospace'}`;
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
