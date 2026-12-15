import { addIcon } from 'obsidian';

export const VT_ICON = {
  noteToTerminal: 'vt-note-to-terminal',
  terminalToNote: 'vt-terminal-to-note',
} as const;

// Minimalist note -> terminal icon (100x100, Lucide-matched stroke)
const NOTE_TO_TERMINAL_SVG = `
  <path d="M16 18h28l10 10v54H16z" fill="none" stroke="currentColor" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round" />
  <path d="M44 18v10h10" fill="none" stroke="currentColor" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round" />
  <path d="M48 52h36" fill="none" stroke="currentColor" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round" />
  <path d="M72 40l12 12-12 12" fill="none" stroke="currentColor" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round" />
  <path d="M26 68l8 6-8 6" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" />
`;

// Minimalist terminal -> note icon (100x100, Lucide-matched stroke)
const TERMINAL_TO_NOTE_SVG = `
  <rect x="12" y="20" width="46" height="60" rx="8" fill="none" stroke="currentColor" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round" />
  <path d="M24 40l10 8-10 8" fill="none" stroke="currentColor" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round" />
  <path d="M52 50h36" fill="none" stroke="currentColor" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round" />
  <path d="M76 38l12 12-12 12" fill="none" stroke="currentColor" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round" />
`;

export function registerCustomIcons(): void {
  addIcon(VT_ICON.noteToTerminal, NOTE_TO_TERMINAL_SVG);
  addIcon(VT_ICON.terminalToNote, TERMINAL_TO_NOTE_SVG);
}
