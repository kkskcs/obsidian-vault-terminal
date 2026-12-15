import { Setting } from 'obsidian';
import { openExternalUrl } from '../../utils/obsidianInternals';

export function buildTwoLineDesc(
  summary: string,
  detail: string[],
  showDetail = true,
  selectable = false,
): DocumentFragment {
  const frag = document.createDocumentFragment();
  const summaryEl = document.createElement('div');
  summaryEl.textContent = summary;
  frag.append(summaryEl);
  if (showDetail && detail.length > 0) {
    const detailEl = document.createElement('div');
    detailEl.className = 'vault-terminal-settings-desc-detail';
    if (selectable) {
      detailEl.addClass('vault-terminal-settings-desc-detail-selectable');
    }
    for (const item of detail) {
      detailEl.createEl('span', {
        cls: 'vault-terminal-settings-desc-chip',
        text: item,
      });
    }
    frag.append(detailEl);
  }
  return frag;
}

export function renderExternalLink(container: HTMLElement, name: string, url: string): Setting {
  return new Setting(container)
    .setName(name)
    .setDesc(url)
    .addButton((button) => button.setButtonText('Open').onClick(() => openExternalUrl(url)));
}

export interface ExpandableSectionOptions {
  container: HTMLElement;
  name: string;
  summary: string;
  chips: string[];
  initialOpen: boolean;
  selectable?: boolean;
  onToggle: (isOpen: boolean) => void;
}

export function createExpandableSection(options: ExpandableSectionOptions): {
  header: Setting;
  body: HTMLElement;
} {
  let isOpen = options.initialOpen;
  const header = new Setting(options.container)
    .setName(options.name)
    .setDesc(
      buildTwoLineDesc(options.summary, options.chips, !isOpen, options.selectable ?? false),
    );

  const body = options.container.createDiv({ cls: 'vault-terminal-profile-inline-editor' });
  body.toggleClass('is-open', isOpen);

  header.controlEl.createEl('span', { cls: 'vault-terminal-profile-expand-spacer' });
  header.addExtraButton((b) => {
    b.setIcon(isOpen ? 'chevron-up' : 'chevron-down').setTooltip('Expand');
    b.onClick(() => {
      isOpen = !isOpen;
      options.onToggle(isOpen);
      body.toggleClass('is-open', isOpen);
      header.setDesc(
        buildTwoLineDesc(options.summary, options.chips, !isOpen, options.selectable ?? false),
      );
      b.setIcon(isOpen ? 'chevron-up' : 'chevron-down');
    });
    return b;
  });

  return { header, body };
}
