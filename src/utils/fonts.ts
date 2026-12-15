const MONOSPACE_FONTS = [
  'Cascadia Code',
  'Cascadia Mono',
  'Consolas',
  'Courier New',
  'D2Coding',
  'DejaVu Sans Mono',
  'Fira Code',
  'Fira Mono',
  'Hack',
  'IBM Plex Mono',
  'Inconsolata',
  'JetBrains Mono',
  'Liberation Mono',
  'Menlo',
  'MesloLGS NF',
  'Monaco',
  'Noto Sans Mono',
  'SF Mono',
  'Source Code Pro',
  'Ubuntu Mono',
];

export async function getSystemFonts(): Promise<string[]> {
  return MONOSPACE_FONTS;
}
