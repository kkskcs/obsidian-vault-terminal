import { App, PluginSettingTab } from 'obsidian';
import { ConfigManager } from '../config/configManager';
import type VaultTerminalPlugin from '../main';
import { renderAboutTab } from './settings/aboutTab';
import { GeneralTabState, renderGeneralTab } from './settings/generalTab';
import { renderProfileTab } from './settings/profileTab';
import { renderRuntimeTab, RuntimeTabState } from './settings/runtimeTab';
import { renderSnippetsTab, SnippetsTabState } from './settings/snippetsTab';
import { renderToolbarTab, ToolbarTabState } from './settings/toolbarTab';

type TabId = 'general' | 'profile' | 'toolbar' | 'snippets' | 'runtime' | 'about';

export class VaultTerminalSettingTab extends PluginSettingTab {
  private activeTab: TabId = 'general';
  private generalState: GeneralTabState = { envSectionOpen: { builtin: false, custom: false } };
  private toolbarState: ToolbarTabState = {
    toolsSectionOpen: { builtin: false, custom: false },
    toolbarRowsDraft: null,
    toolbarRowOpen: {},
  };
  private snippetsState: SnippetsTabState = {
    snippetGroups: ['Common'],
    snippetGroupOpen: {},
  };
  private runtimeState: RuntimeTabState = {
    status: null,
    loading: false,
    lastChecked: null,
  };

  constructor(
    app: App,
    private readonly vaultTerminalPlugin: VaultTerminalPlugin,
    private readonly configManager: ConfigManager,
  ) {
    super(app, vaultTerminalPlugin);
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    this.renderTabNav(containerEl);

    const body = containerEl.createDiv({ cls: 'vault-terminal-settings-body' });
    const redisplay = () => this.display();

    if (this.activeTab === 'general') {
      renderGeneralTab(
        body,
        this.app,
        this.vaultTerminalPlugin.getPluginDirectory(),
        this.configManager,
        this.generalState,
        redisplay,
      );
    } else if (this.activeTab === 'profile') {
      renderProfileTab(body, this.app, this.configManager, redisplay);
    } else if (this.activeTab === 'toolbar') {
      renderToolbarTab(body, this.configManager, this.toolbarState, redisplay);
    } else if (this.activeTab === 'snippets') {
      renderSnippetsTab(body, this.app, this.configManager, this.snippetsState, redisplay);
    } else if (this.activeTab === 'runtime') {
      renderRuntimeTab(
        body,
        this.vaultTerminalPlugin,
        this.configManager,
        this.runtimeState,
        redisplay,
      );
    } else {
      renderAboutTab(body, this.vaultTerminalPlugin);
    }
  }

  openRuntimeTab(): void {
    this.activeTab = 'runtime';
    this.display();
  }

  private renderTabNav(container: HTMLElement): void {
    const nav = container.createDiv({ cls: 'vault-terminal-settings-nav' });
    const tabs: { id: TabId; label: string }[] = [
      { id: 'general', label: 'General' },
      { id: 'profile', label: 'Profile' },
      { id: 'toolbar', label: 'Toolbar' },
      { id: 'snippets', label: 'Snippets' },
      { id: 'runtime', label: 'Runtime' },
      { id: 'about', label: 'About' },
    ];
    for (const tab of tabs) {
      const cls = ['vault-terminal-settings-tab'];
      if (this.activeTab === tab.id) cls.push('is-active');
      const btn = nav.createEl('button', { text: tab.label, cls: cls.join(' ') });
      btn.addEventListener('click', () => {
        this.activeTab = tab.id;
        this.display();
      });
    }
  }
}
