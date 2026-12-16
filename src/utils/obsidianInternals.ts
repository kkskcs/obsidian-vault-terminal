import { Terminal } from '@xterm/xterm';
import { App, WorkspaceLeaf } from 'obsidian';

export interface SerializedWorkspaceItem {
  id: string;
  type: 'leaf' | 'tabs' | 'split';
  direction?: 'vertical' | 'horizontal';
  currentTab?: number;
  children?: SerializedWorkspaceItem[];
}

export function openPluginSettingsTab(app: App, pluginId: string): void {
  const setting = (app as unknown as { setting?: { open(): void; openTabById(id: string): void } })
    .setting;
  setting?.open();
  setting?.openTabById(pluginId);
}

export function getEnabledInternalPlugin(app: App, id: string): unknown {
  const internalPlugins = (
    app as unknown as { internalPlugins?: { getEnabledPluginById(pluginId: string): unknown } }
  ).internalPlugins;
  return internalPlugins?.getEnabledPluginById(id);
}

export function openExternalUrl(url: string): void {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  require('electron').shell.openExternal(url);
}

export function openPathInSystem(filePath: string): Promise<string> {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  return require('electron').shell.openPath(filePath);
}

export function getFilePathFromDrop(file: File): string {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const electron = require('electron') as {
      webUtils?: { getPathForFile(f: File): string };
    };
    if (electron.webUtils?.getPathForFile) {
      return electron.webUtils.getPathForFile(file);
    }
  } catch {
    // fallback for older Electron versions
  }
  return (file as File & { path?: string }).path ?? '';
}

export function createLeafInTabGroup(app: App, tabs: unknown): WorkspaceLeaf {
  return (
    app.workspace as unknown as { createLeafInTabGroup(t?: unknown): WorkspaceLeaf }
  ).createLeafInTabGroup(tabs);
}

export function serializeWorkspaceItem(item: unknown): SerializedWorkspaceItem | undefined {
  return (item as { serialize?: () => SerializedWorkspaceItem } | null | undefined)?.serialize?.();
}

export function getVaultNewLinkFormat(app: App): 'shortest' | 'relative' | 'absolute' {
  const format = (app.vault as unknown as { config?: { newLinkFormat?: string } }).config?.newLinkFormat;
  if (format === 'relative' || format === 'absolute') {
    return format;
  }
  return 'shortest';
}

export function getLeafTabHeaderEl(leaf: WorkspaceLeaf): HTMLElement | null {
  return (leaf as unknown as { tabHeaderEl?: HTMLElement }).tabHeaderEl ?? null;
}

export function updateLeafHeader(leaf: WorkspaceLeaf): void {
  (leaf as unknown as { updateHeader?: () => void }).updateHeader?.();
}

export function getTerminalCellSize(terminal: Terminal): { w: number; h: number } {
  const dims = (
    terminal as unknown as {
      _core?: {
        _renderService?: { dimensions?: { css?: { cell?: { width: number; height: number } } } };
      };
    }
  )._core?._renderService?.dimensions?.css?.cell;
  if (dims) return { w: dims.width, h: dims.height };

  const screen = terminal.element?.querySelector('.xterm-screen') as HTMLElement | null;
  if (!screen) return { w: 8, h: 16 };
  return {
    w: screen.offsetWidth / terminal.cols,
    h: screen.offsetHeight / terminal.rows,
  };
}
