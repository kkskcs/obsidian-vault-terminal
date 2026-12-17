import { Setting } from 'obsidian';
import type VaultTerminalPlugin from '../../main';
import { AUTHOR_NAME, REPOSITORY_URL, THIRD_PARTY_NOTICES_URL } from '../links';
import { renderExternalLink } from './shared';

export function renderAboutTab(container: HTMLElement, plugin: VaultTerminalPlugin): void {
  container.createEl('h3', { text: 'About' });

  new Setting(container)
    .setName('Vault Terminal')
    .setDesc('Embedded terminal for Obsidian with vault-aware actions and links.');

  new Setting(container).setName('Version').setDesc(plugin.manifest.version);

  new Setting(container).setName('Author').setDesc(AUTHOR_NAME);

  renderExternalLink(container, 'GitHub repository', REPOSITORY_URL);
  renderExternalLink(container, 'Open-source licenses', THIRD_PARTY_NOTICES_URL);

  new Setting(container).setName('License').setDesc('MIT');
}
