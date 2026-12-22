import { App, FileSystemAdapter, Notice } from 'obsidian';
import * as os from 'os';
import { machineIdSync } from 'node-machine-id';
import { PRESET_DEFINITIONS } from './presets';
import { DEFAULT_PROFILE_NAME } from './themeConstants';

export interface ProfileTheme {
  background?: string;
  foreground?: string;
  cursor?: string;
  black?: string;
  red?: string;
  green?: string;
  yellow?: string;
  blue?: string;
  magenta?: string;
  cyan?: string;
  white?: string;
  brightBlack?: string;
  brightRed?: string;
  brightGreen?: string;
  brightYellow?: string;
  brightBlue?: string;
  brightMagenta?: string;
  brightCyan?: string;
  brightWhite?: string;
}

export interface Profile {
  theme: ProfileTheme;
  matchObsidianBackground?: boolean;
}

export interface AddToNoteConfig {
  lines: number;
  askLines: boolean;
}

export type OpenLocation = 'tab' | 'split-right' | 'split-left' | 'split-down' | 'split-up';

export interface OpenBehaviorConfig {
  location: OpenLocation;
  pinned: boolean;
}

export interface RuntimeConfig {
  pythonPath?: string;
}

export type MachineRuntimeMap = Record<string, RuntimeConfig>;

export type ShellOption = string;
export type PlatformShellMap = Partial<Record<NodeJS.Platform, ShellOption>>;

export type LocaleSetting = 'system' | 'app' | (string & {});

export interface EnvVarConfig {
  value: string;
  description?: string;
}

export type EnvVarEntry = string | EnvVarConfig;

export const LOCALE_OPTIONS: Record<string, string> = {
  system: '⚙ System default',
  app: '⚙ Follow Obsidian',
  'am_ET.UTF-8': 'አማርኛ',
  'ar_SA.UTF-8': 'العربية',
  'be_BY.UTF-8': 'Беларуская мова',
  'bn_BD.UTF-8': 'বাংলা',
  'ca_ES.UTF-8': 'Català',
  'cs_CZ.UTF-8': 'Čeština',
  'da_DK.UTF-8': 'Dansk',
  'de_DE.UTF-8': 'Deutsch',
  'el_GR.UTF-8': 'Ελληνικά',
  'en_US.UTF-8': 'English',
  'en_GB.UTF-8': 'English (GB)',
  'es_ES.UTF-8': 'Español',
  'fa_IR.UTF-8': 'فارسی',
  'fi_FI.UTF-8': 'Suomi',
  'fr_FR.UTF-8': 'Français',
  'ga_IE.UTF-8': 'Gaeilge',
  'he_IL.UTF-8': 'עברית',
  'hu_HU.UTF-8': 'Magyar',
  'id_ID.UTF-8': 'Bahasa Indonesia',
  'it_IT.UTF-8': 'Italiano',
  'ja_JP.UTF-8': '日本語',
  'ka_GE.UTF-8': 'ქართული',
  'km_KH.UTF-8': 'ខេមរភាសា',
  'ko_KR.UTF-8': '한국어',
  'lv_LV.UTF-8': 'Latviešu',
  'ms_MY.UTF-8': 'Bahasa Melayu',
  'ne_NP.UTF-8': 'नेपाली',
  'nl_NL.UTF-8': 'Nederlands',
  'no_NO.UTF-8': 'Norsk',
  'pl_PL.UTF-8': 'Język polski',
  'pt_PT.UTF-8': 'Português',
  'pt_BR.UTF-8': 'Português (Brasil)',
  'ro_RO.UTF-8': 'Română',
  'ru_RU.UTF-8': 'Русский',
  'sa_IN.UTF-8': 'संस्कृतम्',
  'sk_SK.UTF-8': 'Slovenčina',
  'sq_AL.UTF-8': 'Shqip',
  'sr_RS.UTF-8': 'Српски језик',
  'sv_SE.UTF-8': 'Svenska',
  'th_TH.UTF-8': 'ไทย',
  'tr_TR.UTF-8': 'Türkçe',
  'uk_UA.UTF-8': 'Українська',
  'uz_UZ.UTF-8': 'Oʻzbekcha',
  'vi_VN.UTF-8': 'Tiếng Việt',
  'zh_CN.UTF-8': '中文 (简体)',
  'zh_TW.UTF-8': '中文 (繁體)',
};

// Maps Obsidian language codes to LANG values
const APP_LOCALE_MAP: Record<string, string> = {
  am: 'am_ET.UTF-8',
  ar: 'ar_SA.UTF-8',
  be: 'be_BY.UTF-8',
  bn: 'bn_BD.UTF-8',
  ca: 'ca_ES.UTF-8',
  cs: 'cs_CZ.UTF-8',
  da: 'da_DK.UTF-8',
  de: 'de_DE.UTF-8',
  el: 'el_GR.UTF-8',
  en: 'en_US.UTF-8',
  'en-GB': 'en_GB.UTF-8',
  es: 'es_ES.UTF-8',
  fa: 'fa_IR.UTF-8',
  fi: 'fi_FI.UTF-8',
  fr: 'fr_FR.UTF-8',
  ga: 'ga_IE.UTF-8',
  he: 'he_IL.UTF-8',
  hu: 'hu_HU.UTF-8',
  id: 'id_ID.UTF-8',
  it: 'it_IT.UTF-8',
  ja: 'ja_JP.UTF-8',
  ka: 'ka_GE.UTF-8',
  kh: 'km_KH.UTF-8',
  ko: 'ko_KR.UTF-8',
  lv: 'lv_LV.UTF-8',
  ms: 'ms_MY.UTF-8',
  ne: 'ne_NP.UTF-8',
  nl: 'nl_NL.UTF-8',
  no: 'no_NO.UTF-8',
  pl: 'pl_PL.UTF-8',
  pt: 'pt_PT.UTF-8',
  'pt-BR': 'pt_BR.UTF-8',
  ro: 'ro_RO.UTF-8',
  ru: 'ru_RU.UTF-8',
  sa: 'sa_IN.UTF-8',
  sk: 'sk_SK.UTF-8',
  sq: 'sq_AL.UTF-8',
  sr: 'sr_RS.UTF-8',
  sv: 'sv_SE.UTF-8',
  th: 'th_TH.UTF-8',
  tr: 'tr_TR.UTF-8',
  uk: 'uk_UA.UTF-8',
  uz: 'uz_UZ.UTF-8',
  vi: 'vi_VN.UTF-8',
  zh: 'zh_CN.UTF-8',
  'zh-TW': 'zh_TW.UTF-8',
};

export function resolveLocale(setting: LocaleSetting, appLocale: string): string | undefined {
  if (setting === 'system') return undefined;
  if (setting === 'app') return APP_LOCALE_MAP[appLocale] ?? undefined;
  return setting;
}

export function normalizeEnvEntry(entry: EnvVarEntry | undefined): EnvVarConfig {
  if (typeof entry === 'string') return { value: entry };
  return { value: entry?.value ?? '', description: entry?.description?.trim() || undefined };
}

export function flattenEnvVars(env?: Record<string, EnvVarEntry>): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, entry] of Object.entries(env ?? {})) {
    result[key] = normalizeEnvEntry(entry).value;
  }
  return result;
}

export interface TerminalOptions {
  fontFamily?: string;
  fallbackFontFamily?: string;
  fontSize?: number;
  lineHeight?: number;
  cursorStyle?: 'block' | 'underline' | 'bar';
  scrollback?: number;
  /** Color `[[wikilinks]]` in terminal output with the Obsidian link color. Defaults to on. */
  highlightWikilinks?: boolean;
}

export interface VaultTerminalConfig {
  version?: string;
  vaultRoot?: boolean;
  locale?: LocaleSetting;
  runtime?: MachineRuntimeMap;
  shells?: PlatformShellMap;
  terminalOptions?: TerminalOptions;
  profiles?: Record<string, Profile>;
  defaultProfile?: string;
  env?: Record<string, EnvVarEntry>;
  openBehavior?: OpenBehaviorConfig;
  addToNote?: AddToNoteConfig;
}

interface ConfigDataStore {
  loadData(): Promise<unknown>;
  saveData(data: unknown): Promise<void>;
}

export const PREDEFINED_PROFILES: Record<string, Profile> = {};
for (const [id, definition] of Object.entries(PRESET_DEFINITIONS)) {
  PREDEFINED_PROFILES[id] = { theme: { ...definition.theme } };
}

export function cloneProfile(profile: Profile): Profile {
  return {
    ...profile,
    theme: { ...profile.theme },
  };
}

const DEFAULT_CONFIG: VaultTerminalConfig = {
  version: '1.0.0',
  vaultRoot: true,
  locale: 'system',
  // Unset terminal options fall back to the DEFAULT_* constants, so future default changes reach existing users.
  terminalOptions: {},
  profiles: {
    [DEFAULT_PROFILE_NAME]: cloneProfile(PREDEFINED_PROFILES[DEFAULT_PROFILE_NAME]),
  },
  defaultProfile: DEFAULT_PROFILE_NAME,
  env: {},
  openBehavior: { location: 'split-down', pinned: true },
  addToNote: { lines: 200, askLines: true },
};

export class ConfigManager {
  private config: VaultTerminalConfig = { ...DEFAULT_CONFIG };
  private listeners: Array<() => void> = [];
  private cachedMachineId: string | null = null;

  constructor(
    private readonly app: App,
    private readonly dataStore: ConfigDataStore,
  ) {}

  onChanged(cb: () => void): () => void {
    this.listeners.push(cb);
    return () => { this.listeners = this.listeners.filter((l) => l !== cb); };
  }

  async load(): Promise<void> {
    try {
      const stored = await this.dataStore.loadData();
      if (stored && typeof stored === 'object') {
        this.config = { ...DEFAULT_CONFIG, ...(stored as VaultTerminalConfig) };
        return;
      }

      this.config = { ...DEFAULT_CONFIG };
      await this.save();
    } catch {
      new Notice('vault-terminal: Failed to load settings, using defaults.');
      this.config = { ...DEFAULT_CONFIG };
    }
  }

  get(): Readonly<VaultTerminalConfig> {
    return this.config;
  }

  update(partial: Partial<VaultTerminalConfig>): void {
    this.config = { ...this.config, ...partial };
  }

  async save(): Promise<void> {
    await this.dataStore.saveData(this.config);
    for (const cb of this.listeners) cb();
  }

  getVaultRoot(): string {
    const { adapter } = this.app.vault;
    if (adapter instanceof FileSystemAdapter) {
      return adapter.getBasePath();
    }
    return process.cwd();
  }

  getMachineId(): string {
    if (this.cachedMachineId) {
      return this.cachedMachineId;
    }
    try {
      this.cachedMachineId = machineIdSync(true);
    } catch {
      this.cachedMachineId = `${process.platform}-${os.hostname()}`;
    }
    return this.cachedMachineId;
  }

  getMachineRuntime(): RuntimeConfig {
    return this.config.runtime?.[this.getMachineId()] ?? {};
  }

  updateMachineRuntime(partial: Partial<RuntimeConfig>): void {
    const id = this.getMachineId();
    const current = this.config.runtime?.[id] ?? {};
    this.config = {
      ...this.config,
      runtime: { ...this.config.runtime, [id]: { ...current, ...partial } },
    };
  }

  getShell(): string | undefined {
    return this.config.shells?.[process.platform];
  }

  setShell(shell: string | undefined): void {
    this.config = {
      ...this.config,
      shells: { ...this.config.shells, [process.platform]: shell },
    };
  }
}
