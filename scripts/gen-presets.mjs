// Generates src/config/presets.ts from the MIT-licensed iTerm2-Color-Schemes collection.
// Usage: node scripts/gen-presets.mjs
// Requires network access. License info of each upstream project is read from the GitHub API.
import fs from "fs";
import path from "path";

const AGGREGATE = "https://github.com/mbadolato/iTerm2-Color-Schemes";
const RAW = "https://raw.githubusercontent.com/mbadolato/iTerm2-Color-Schemes/master/windowsterminal/";

// id, upstream scheme name (windowsterminal/<name>.json), upstream project (credit).
const SOURCED = [
	["vscode-dark", "Dark+", "microsoft/vscode"],
	["ayu-mirage", "Ayu Mirage", "ayu-theme/ayu-colors"],
	["catppuccin-mocha", "Catppuccin Mocha", "catppuccin/catppuccin"],
	["catppuccin-macchiato", "Catppuccin Macchiato", "catppuccin/catppuccin"],
	["catppuccin-frappe", "Catppuccin Frappe", "catppuccin/catppuccin"],
	["catppuccin-latte", "Catppuccin Latte", "catppuccin/catppuccin"],
	["cobalt2", "Cobalt2", "wesbos/Cobalt2-VSCode"],
	["dracula", "Dracula", "dracula/dracula-theme"],
	["everforest-dark", "Everforest Dark Med", "sainnhe/everforest"],
	["github-dark", "GitHub Dark Default", "primer/github-vscode-theme"],
	["github-dark-dimmed", "GitHub Dark Dimmed", "primer/github-vscode-theme"],
	["github-light", "GitHub Light Default", "primer/github-vscode-theme"],
	["gruvbox-dark", "Gruvbox Dark", "morhetz/gruvbox"],
	["gruvbox-light", "Gruvbox Light", "morhetz/gruvbox"],
	["kanagawa-wave", "Kanagawa Wave", "rebelot/kanagawa.nvim"],
	["night-owl", "Night Owl", "sdras/night-owl-vscode-theme"],
	["nightfox", "Nightfox", "EdenEast/nightfox.nvim"],
	["nord", "Nord", "nordtheme/nord"],
	["one-dark", "Atom One Dark", "atom/atom"],
	["one-light", "Atom One Light", "atom/atom"],
	["poimandres", "Poimandres", "drcmda/poimandres-theme"],
	["rose-pine", "Rose Pine", "rose-pine/rose-pine-theme"],
	["rose-pine-dawn", "Rose Pine Dawn", "rose-pine/rose-pine-theme"],
	["selenized-dark", "Selenized Dark", "jan-warchol/selenized"],
	["selenized-light", "Selenized Light", "jan-warchol/selenized"],
	["snazzy", "Snazzy", "sindresorhus/hyper-snazzy"],
	["solarized-dark", "iTerm2 Solarized Dark", "altercation/solarized"],
	["solarized-light", "iTerm2 Solarized Light", "altercation/solarized"],
	["tokyo-night", "TokyoNight", "enkia/tokyo-night-vscode-theme"],
	["tokyo-night-light", "TokyoNight Day", "enkia/tokyo-night-vscode-theme"],
	["tomorrow-night", "Tomorrow Night", "chriskempson/tomorrow-theme"],
];

// Palettes created for this plugin (no upstream).
const ORIGINAL = {
	amber: {
		background: "#0c0c00", foreground: "#ffb000", cursor: "#ffb000",
		black: "#0c0c00", red: "#884400", green: "#886600", yellow: "#aa8800",
		blue: "#664400", magenta: "#885500", cyan: "#887700", white: "#ffb000",
		brightBlack: "#664400", brightRed: "#ffaa00", brightGreen: "#ffcc00", brightYellow: "#ffdd44",
		brightBlue: "#ff9900", brightMagenta: "#ffbb44", brightCyan: "#ffcc66", brightWhite: "#ffe599",
	},
	matrix: {
		background: "#000000", foreground: "#00ff41", cursor: "#00ff41",
		black: "#000000", red: "#003b00", green: "#007700", yellow: "#00bb00",
		blue: "#002200", magenta: "#005500", cyan: "#007744", white: "#00ff41",
		brightBlack: "#003300", brightRed: "#00cc33", brightGreen: "#00ff41", brightYellow: "#33ff66",
		brightBlue: "#00aa22", brightMagenta: "#00dd44", brightCyan: "#44ffaa", brightWhite: "#aaffcc",
	},
	"phosphor-blue": {
		background: "#000814", foreground: "#00b4ff", cursor: "#00b4ff",
		black: "#000814", red: "#004488", green: "#006699", yellow: "#0088bb",
		blue: "#003366", magenta: "#005577", cyan: "#0099cc", white: "#00b4ff",
		brightBlack: "#003366", brightRed: "#00aadd", brightGreen: "#00ccff", brightYellow: "#44ddff",
		brightBlue: "#0088cc", brightMagenta: "#22ccff", brightCyan: "#66ddff", brightWhite: "#aaeeff",
	},
	sakura: {
		background: "#1a0a14", foreground: "#ffb8d1", cursor: "#ff6ea7",
		black: "#2d1020", red: "#ff6ea7", green: "#b8e0a0", yellow: "#ffd0a0",
		blue: "#a0c0ff", magenta: "#ffb8d1", cyan: "#b0e8e8", white: "#f8d0e0",
		brightBlack: "#5a2040", brightRed: "#ff9cc0", brightGreen: "#d0f0b8", brightYellow: "#ffe8c0",
		brightBlue: "#c0d8ff", brightMagenta: "#ffd0e8", brightCyan: "#c8f0f0", brightWhite: "#fff0f5",
	},
	sunset: {
		background: "#1a0a00", foreground: "#ffcba4", cursor: "#ff8c42",
		black: "#1a0a00", red: "#ff4500", green: "#c8a400", yellow: "#ff8c00",
		blue: "#c45000", magenta: "#ff6b35", cyan: "#e8a000", white: "#ffcba4",
		brightBlack: "#5c2a00", brightRed: "#ff6b35", brightGreen: "#ffd700", brightYellow: "#ffaa44",
		brightBlue: "#ff8c42", brightMagenta: "#ff9966", brightCyan: "#ffcc44", brightWhite: "#ffe8cc",
	},
	ocean2: {
		background: "#0a1628", foreground: "#a8d8ea", cursor: "#56ccf2",
		black: "#0a1628", red: "#eb5757", green: "#27ae60", yellow: "#f2c94c",
		blue: "#2d9cdb", magenta: "#9b51e0", cyan: "#56ccf2", white: "#a8d8ea",
		brightBlack: "#1e3a5f", brightRed: "#ff7979", brightGreen: "#6fcf97", brightYellow: "#f9e784",
		brightBlue: "#56b4e9", brightMagenta: "#bb6bd9", brightCyan: "#81ecec", brightWhite: "#dff6ff",
	},
};

const KEYS = [
	"background", "foreground", "cursor",
	"black", "red", "green", "yellow", "blue", "magenta", "cyan", "white",
	"brightBlack", "brightRed", "brightGreen", "brightYellow", "brightBlue", "brightMagenta", "brightCyan", "brightWhite",
];

async function getJson(url) {
	const res = await fetch(url, { headers: { "User-Agent": "vault-terminal-gen-presets" } });
	if (!res.ok) throw new Error(`${res.status} ${url}`);
	return res.json();
}

function convert(raw) {
	const map = { cursor: "cursorColor", magenta: "purple", brightMagenta: "brightPurple" };
	const theme = {};
	for (const key of KEYS) {
		const value = raw[map[key] ?? key];
		if (!value) throw new Error(`missing ${key} in ${raw.name}`);
		theme[key] = String(value).toLowerCase();
	}
	return theme;
}

// GitHub cannot detect these licenses automatically; verified manually in the upstream repositories.
const LICENSE_OVERRIDES = {
	"morhetz/gruvbox": "MIT", // README states "MIT/X11" (no LICENSE file)
	"chriskempson/tomorrow-theme": "MIT", // LICENSE.md: "released under the MIT License"
};

// Licenses verified once and cached in scripts/preset-licenses.json (the unauthenticated
// GitHub API allows only 60 requests per hour). Delete an entry to look it up again.
const LICENSE_CACHE_PATH = path.resolve("scripts/preset-licenses.json");
const licenseCache = fs.existsSync(LICENSE_CACHE_PATH)
	? new Map(Object.entries(JSON.parse(fs.readFileSync(LICENSE_CACHE_PATH, "utf8"))))
	: new Map();

async function licenseOf(repo) {
	if (LICENSE_OVERRIDES[repo]) return LICENSE_OVERRIDES[repo];
	if (licenseCache.has(repo)) return licenseCache.get(repo);
	const data = await getJson(`https://api.github.com/repos/${repo}/license`);
	const id = data?.license?.spdx_id;
	if (!id || id === "NOASSERTION") {
		throw new Error(`Cannot determine license of ${repo}; verify manually and add it to LICENSE_OVERRIDES.`);
	}
	licenseCache.set(repo, id);
	fs.writeFileSync(LICENSE_CACHE_PATH, JSON.stringify(Object.fromEntries([...licenseCache].sort()), null, 2) + "\n");
	return id;
}

const out = {};
const rows = [];
for (const [id, upstream, repo] of SOURCED) {
	const raw = await getJson(RAW + encodeURIComponent(upstream) + ".json");
	const license = await licenseOf(repo);
	out[id] = {
		theme: convert(raw),
		source: { scheme: upstream, project: repo, url: `https://github.com/${repo}`, license, via: AGGREGATE },
	};
	rows.push({ id, upstream, repo, license });
	console.error(`ok  ${id.padEnd(22)} ${upstream.padEnd(26)} ${repo} (${license})`);
}
for (const [id, theme] of Object.entries(ORIGINAL)) {
	out[id] = { theme, source: { scheme: id, project: "obsidian-vault-terminal", url: "https://github.com/kkskcs/obsidian-vault-terminal", license: "MIT" } };
}

const header = `// GENERATED by scripts/gen-presets.mjs. Do not edit by hand.
// Color values come from ${AGGREGATE} (MIT License, Copyright (c) 2011 to Present Mark Badolato).
// Each preset credits the original theme project. See THIRD_PARTY_NOTICES.md.
import type { ProfileTheme } from './configManager';

export interface PresetSource {
  /** Scheme name in the upstream collection. */
  scheme: string;
  /** Original theme project (GitHub owner/repo). */
  project: string;
  url: string;
  /** SPDX license id of the original project, as reported by GitHub. */
  license: string;
  /** Collection the values were taken from. */
  via?: string;
}

export interface PresetDefinition {
  theme: ProfileTheme;
  source: PresetSource;
}

export const PRESET_DEFINITIONS: Record<string, PresetDefinition> = `;
fs.writeFileSync(
	path.resolve("src/config/presets.ts"),
	header + JSON.stringify(out, null, 2).replace(/"([A-Za-z]+)":/g, "$1:").replace(/"/g, "'") + ";\n",
);

const table = [
	"| Preset id | Scheme | Original project | License |",
	"| --- | --- | --- | --- |",
	...rows.map((r) => `| \`${r.id}\` | ${r.upstream} | [${r.repo}](https://github.com/${r.repo}) | ${r.license} |`),
].join("\n");

const noticesPath = path.resolve("THIRD_PARTY_NOTICES.md");
const notices = fs.readFileSync(noticesPath, "utf8");
const markerRe = /<!-- presets:start -->[\s\S]*<!-- presets:end -->/;
if (!markerRe.test(notices)) throw new Error("presets markers missing in THIRD_PARTY_NOTICES.md");
fs.writeFileSync(noticesPath, notices.replace(markerRe, `<!-- presets:start -->\n${table}\n<!-- presets:end -->`));
console.error(`\nWrote src/config/presets.ts (${Object.keys(out).length} presets) and updated THIRD_PARTY_NOTICES.md`);
