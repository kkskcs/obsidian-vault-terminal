const DEFAULT_LINK_RGB: [number, number, number] = [138, 180, 248];
const ESC = String.fromCharCode(0x1b);
const WIKILINK_HIGHLIGHT_RE = new RegExp(`\\[\\[[^\\[\\]\\r\\n${ESC}]+\\]\\]`, 'g');
const CONTROL_IN_PENDING_RE = new RegExp(`[\\r\\n${ESC}]`);
const MAX_PENDING_LEN = 120;
const FLUSH_DELAY_MS = 20;

export function parseCssColorToRgb(color: string): [number, number, number] | null {
  const trimmed = color.trim();
  const rgbMatch = trimmed.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/);
  if (rgbMatch) {
    return [Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3])];
  }

  const hex = trimmed.replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(hex)) {
    return [
      parseInt(hex[0] + hex[0], 16),
      parseInt(hex[1] + hex[1], 16),
      parseInt(hex[2] + hex[2], 16),
    ];
  }
  if (/^[0-9a-fA-F]{6}$/.test(hex)) {
    return [
      parseInt(hex.slice(0, 2), 16),
      parseInt(hex.slice(2, 4), 16),
      parseInt(hex.slice(4, 6), 16),
    ];
  }
  return null;
}

export function resolveObsidianLinkColorRgb(): [number, number, number] {
  if (typeof activeDocument === 'undefined' || !activeDocument.body) {
    return DEFAULT_LINK_RGB;
  }
  const probe = activeDocument.createElement('span');
  probe.className = 'vault-terminal-link-probe';
  activeDocument.body.appendChild(probe);
  const computed = getComputedStyle(probe).color;
  probe.remove();
  return parseCssColorToRgb(computed) ?? DEFAULT_LINK_RGB;
}

export function highlightWikilinksInText(text: string, rgb: [number, number, number]): string {
  const [r, g, b] = rgb;
  const prefix = `\x1b[4;38;2;${r};${g};${b}m`;
  const suffix = '\x1b[24;39m';
  return text.replace(WIKILINK_HIGHLIGHT_RE, (match) => `${prefix}${match}${suffix}`);
}

function findPendingStart(text: string): number {
  const tailStart = Math.max(0, text.length - MAX_PENDING_LEN);
  const lastOpen = text.lastIndexOf('[[', text.length - 1);
  if (lastOpen >= tailStart) {
    const after = text.slice(lastOpen);
    if (!after.includes(']]') && !CONTROL_IN_PENDING_RE.test(after)) {
      return lastOpen;
    }
  }
  if (text.endsWith('[')) {
    return text.length - 1;
  }
  return -1;
}

export class WikilinkStreamHighlighter {
  private rgb: [number, number, number];
  private enabled = true;
  private pending = '';
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    rgb: [number, number, number],
    private readonly emit: (data: string) => void,
  ) {
    this.rgb = rgb;
  }

  setRgb(rgb: [number, number, number]): void {
    this.rgb = rgb;
  }

  /** When disabled, output passes through unchanged. Applies to new output only. */
  setEnabled(enabled: boolean): void {
    if (this.enabled && !enabled) this.flush();
    this.enabled = enabled;
  }

  private render(text: string): string {
    return this.enabled ? highlightWikilinksInText(text, this.rgb) : text;
  }

  write(chunk: string): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }

    const combined = this.pending + chunk;
    this.pending = '';

    const pendingIdx = findPendingStart(combined);
    if (pendingIdx !== -1) {
      const ready = combined.slice(0, pendingIdx);
      this.pending = combined.slice(pendingIdx);
      if (ready) {
        this.emit(this.render(ready));
      }
      this.timer = setTimeout(() => this.flush(), FLUSH_DELAY_MS);
      return;
    }

    if (combined) {
      this.emit(this.render(combined));
    }
  }

  flush(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.pending) {
      const rest = this.pending;
      this.pending = '';
      this.emit(this.render(rest));
    }
  }

  dispose(): void {
    this.flush();
  }
}
