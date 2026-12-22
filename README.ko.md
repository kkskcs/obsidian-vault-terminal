# Vault Terminal

[English](./README.md) | **한국어**

노트와 CLI를 한 화면에서 이어주는 Obsidian 내장 터미널입니다.

[![Obsidian 1.8.7+](https://img.shields.io/badge/Obsidian-1.8.7%2B-7c3aed?logo=obsidian&logoColor=white)](https://obsidian.md)
[![Platform](https://img.shields.io/badge/Desktop-macOS%20%7C%20Linux%20%7C%20Windows-2563eb)](#런타임-설정-runtime-setup)
[![License: MIT](https://img.shields.io/badge/License-MIT-16a34a)](./LICENSE)

![AI CLI에게 볼트 검색을 요청하고, Obsidian 링크 색상으로 강조된 위키링크를 클릭해 노트나 Excalidraw 다이어그램을 바로 여는 화면](docs/screenshots/hero.gif)

> Antigravity CLI(`agy`)를 Vault Terminal 안에서 실행해 녹화한 화면입니다. `[[wikilinks]]`를 출력하는 AI CLI라면 모두 똑같이 동작합니다. 영상에 나오는 `AGENTS.md` 규칙 덕분에 에이전트가 노트를 위키링크로 인용합니다.

## 만든 이유

매일 쓰려고 직접 만든 플러그인입니다. Obsidian과 외부 터미널 창을 오가지 않고 볼트 안에서 바로 작업하고 싶었습니다.

Obsidian에서 AI를 쓸 때는 별도 채팅 UI를 새로 끼워 넣기보다, 내가 쓰던 AI CLI를 실제 터미널에서 그대로 돌리고 노트와 연결하는 쪽이 낫다고 봤습니다. Claude Code, Codex, Gemini CLI, Antigravity CLI 같은 전용 CLI들은 매주 빠르게 바뀝니다. Vault Terminal은 그 기능을 플러그인에 복제하지 않고, 원래 쓰던 CLI와 볼트·셸을 잇는 연결에만 집중합니다.

- 현재 노트의 경로, 선택한 텍스트, 전체 본문을 터미널에 바로 넣습니다.
- 터미널 출력을 색상과 레이아웃 그대로 노트에 기록합니다.
- AI 에이전트가 출력한 `[[wikilink]]`를 클릭 가능한 링크로 바꿔 Obsidian 안에서 바로 엽니다.

## 주요 기능

- **Obsidian 네이티브 통합**: 별도 툴바 없이 Obsidian 뷰 헤더와 `⋮` 메뉴에 들어갑니다. 실시간 탭 상태 점, 동적 탭 제목(`Terminal · <폴더>`), 탭 호버 상세 카드를 지원합니다.
- **노트 → 터미널**: 뷰 헤더 아이콘, 명령 팔레트, 우클릭 메뉴(`file-menu` / `editor-menu`), 드래그 앤 드롭으로 셸 이스케이프된 노트 경로, 선택 영역, 전체 본문을 삽입합니다.
- **터미널 → 노트 (`vault-terminal` 코드블록)**: 드래그 선택한 영역이나 최근 출력을 ANSI 색상과 들여쓰기 그대로 노트에 추가합니다. 캡처한 블록은 원클릭으로 원본 터미널 보기와 순수 텍스트 보기를 전환할 수 있습니다.
- **클릭 가능한 `[[위키링크]]` & 파일 경로**: 출력된 `[[wikilink]]`는 Obsidian 테마의 `--link-color` / `--link-color-hover` 색상으로 실시간 강조되며 클릭 시 Obsidian에서 바로 열립니다. 볼트 외부 파일 경로는 OS 기본 앱으로 열립니다.
- **폰트 & 테마**: 20종 모노스페이스·Nerd Font·CJK 폰트 1클릭 다운로드 및 폴백 폰트 조합, 37종 기본 컬러 프리셋, Obsidian 배경색 동기화(`Match Obsidian background`)를 지원합니다.
- **동기화를 고려한 기기별 런타임**: macOS, Linux, Windows(`pywinpty`)용 Python PTY 백엔드를 사용하며, Python 경로는 기기별(`machineId`)로, 기본 셸은 OS별로 따로 저장합니다.

## 단계별 사용법

### 1. AI 코딩 에이전트와 함께 쓰기 (Claude Code, Codex, Gemini CLI 등)

맨 위 데모 영상의 흐름입니다. 에이전트에게 볼트를 검색하게 하고, 답변에 나온 노트로 바로 이동합니다.

1. 볼트의 `AGENTS.md` 또는 `CLAUDE.md`에 위키링크 지침을 한 번 추가합니다. 붙여넣을 문구는 [AI 에이전트 설정](#ai-에이전트-설정-agentsmd)을 참고하세요.
2. *(선택)* 볼트의 **새 링크 형식**(*New link format*)이 상대 경로나 절대 경로라면, **설정 > Vault Terminal > General > AI Wikilink Guide**의 **Copy for AGENTS.md** 버튼으로 형식에 맞는 문구를 바로 복사할 수 있습니다.
3. Vault Terminal에서 에이전트를 실행하고 노트 검색이나 요약을 요청합니다.
4. 답변에 나온 위키링크가 Obsidian 링크 색상으로 강조됩니다. 클릭하면 해당 노트(또는 `.excalidraw` 다이어그램)가 바로 열리고, 일반 파일 경로(`out/chart.png`, `src/main.ts:42` 등)를 클릭하면 OS 기본 앱으로 열립니다.

### 2. 터미널 열기 & 상태 확인

1. 왼쪽 리본의 **Terminal** 아이콘 클릭, 명령 팔레트(`Cmd/Ctrl+P`)에서 **Open Vault Terminal** 실행, 또는 파일 탐색기 폴더 우클릭 → **Open terminal here**를 선택합니다.
2. 탭 헤더의 상태 점으로 진행 상황을 바로 확인할 수 있습니다:
   - **초록 점**: 현재 활성 터미널 탭 (고정).
   - **회색 점**: 비활성 대기 탭.
   - **깜박이는 주황 점**: 백그라운드 터미널에서 명령어나 AI 에이전트가 출력을 스트리밍 중입니다.
   - **고정 주황 점**: 다른 노트를 보는 동안 백그라운드 터미널의 출력이 완료되었습니다 (해당 탭으로 돌아오면 자동으로 사라집니다).
3. 터미널 탭에 마우스를 올리면 상태 요약 카드(**Status**, **Title**, **Path**, **Shell**, **Profile**)가 표시됩니다.

### 3. 노트 컨텍스트를 터미널로 보내기 (`Note → Terminal`)

터미널 창 우측 상단 뷰 헤더 아이콘이나 우클릭 메뉴를 사용합니다:

1. **Insert current note path** (`file-symlink` 아이콘): 현재 노트의 셸 이스케이프된 경로를 삽입합니다.
2. **Insert selected text** (`quote` 아이콘, 또는 에디터 우클릭 → **Send selection to terminal**): 선택한 텍스트(읽기 모드 선택 포함)를 bracketed paste로 붙여넣습니다.
3. **Insert full note content** (`file-text` 아이콘): 현재 노트 전체 내용을 붙여넣습니다.
4. **드래그 앤 드롭**: 파일 탐색기나 Finder/Explorer에서 파일·폴더를 터미널로 끌어다 놓으면 이스케이프된 경로가 입력됩니다.

![현재 노트 경로를 터미널에 넣고 명령을 실행한 뒤, 출력을 노트로 캡처해 원본 보기와 순수 텍스트 보기를 전환하는 화면](docs/screenshots/note-roundtrip.gif)

### 4. 터미널 출력을 노트로 캡처하기 (`Terminal → Note`)

두 번째 영상 후반부에 나오는 흐름입니다.

1. *(선택)* 터미널에서 원하는 줄을 드래그 선택합니다. 선택하지 않으면 최근 `N`줄을 캡처합니다(**설정 > General**에서 변경 가능).
2. 뷰 헤더의 **Capture terminal output to note** (`file-plus-2` 아이콘)를 클릭합니다.
3. 현재 활성 노트에 터미널 테마·폰트·ANSI 색상이 그대로 보존된 ```` ```vault-terminal ```` 코드블록이 추가됩니다.
4. 코드블록 우측 상단에 마우스를 올려 다음 기능을 사용할 수 있습니다:
   - **보기 전환** (`align-left` ↔ `terminal`): 원본 터미널 보기와 순수 텍스트 보기(ANSI 제거 및 공통 여백 정리) 간 전환
   - **복사** (`copy`): 정리된 순수 텍스트를 클립보드에 복사

### 5. 폰트, 테마 & 프로필 커스터마이징

1. **설정 > Vault Terminal > General**에서 **System / Obsidian default**를 선택하거나 20종의 모노스페이스·Nerd Font·CJK 폰트(JetBrains Mono NF, Fira Code NF, CaskaydiaCove NF, MesloLGS NF, Hack NF, Iosevka NF, Victor Mono NF, IBM Plex Mono, Geist Mono, D2Coding, Nanum Gothic Coding, Galmuri11, Noto Sans Mono, BIZ UDGothic, Noto Sans Mono CJK SC/TC 등)를 원클릭으로 다운로드할 수 있습니다. 주 폰트에 없는 글자(한글, CJK 등)를 보완하려면 **Fallback font**를 함께 지정할 수 있습니다 (`JetBrains Mono NF` + `D2Coding`/`Nanum Gothic Coding`, `Terminess NF` + `Galmuri11` 등 조합 가능).
2. **설정 > Vault Terminal > Profile**에서 37종 프리셋을 고르거나 ANSI 16색을 직접 편집하고 **Match Obsidian background**를 켤 수 있습니다.
3. 뷰 헤더의 **Switch profile** (팔레트 아이콘)로 현재 탭의 프로필만 따로 바꿀 수 있습니다. 선택은 탭에 저장되며, 언제든 **Follow default**로 되돌릴 수 있습니다. 별도로 지정하지 않은 탭은 설정의 **Default profile**을 따릅니다.
4. 뷰 헤더의 **Move this terminal to a new window** 아이콘으로 실행 중인 셸 세션을 끊지 않고 새 창으로 분리할 수 있습니다.

![뷰 헤더의 Switch profile 버튼으로 현재 탭의 컬러 프로필을 즉시 전환하는 화면](docs/screenshots/customize.gif)

<details>
<summary>기본 제공 컬러 프리셋 37종 전체 목록</summary>

- **다크 테마 (23)**: `vscode-dark` *(기본값)*, `ayu-mirage`, `catppuccin-mocha`, `catppuccin-macchiato`, `catppuccin-frappe`, `cobalt2`, `dracula`, `everforest-dark`, `github-dark`, `github-dark-dimmed`, `gruvbox-dark`, `kanagawa-wave`, `night-owl`, `nightfox`, `nord`, `one-dark`, `poimandres`, `rose-pine`, `selenized-dark`, `snazzy`, `solarized-dark`, `tokyo-night`, `tomorrow-night`
- **라이트 테마 (8)**: `catppuccin-latte`, `github-light`, `gruvbox-light`, `one-light`, `rose-pine-dawn`, `selenized-light`, `solarized-light`, `tokyo-night-light`
- **레트로 / 자체 팔레트 (6)**: `amber`, `matrix`, `phosphor-blue`, `sakura`, `sunset`, `ocean2`

</details>

## AI 에이전트 설정 (AGENTS.md)

AI 코딩 에이전트는 지침을 주어야 노트를 `[[wikilink]]` 형식으로 인용합니다. 볼트 루트에서 에이전트를 실행할 때 자동으로 읽는 지침 파일에 아래 내용을 한 번만 추가해 두세요. 에이전트별 파일 이름은 다음과 같습니다:

| 에이전트 | 볼트 루트 파일명 |
| --- | --- |
| 대부분 (Codex, Antigravity CLI `agy`, Cursor, GitHub Copilot, Windsurf, Aider 등 공통 표준) | `AGENTS.md` |
| Claude Code | `CLAUDE.md` |
| Cline / Roo Code | `.clinerules` |

사용 중인 도구가 표에 없다면 해당 도구의 지침 파일 이름을 확인하세요. 볼트 루트에 파일을 만들고 아래 내용을 붙여넣으면 됩니다. **설정 > Vault Terminal > General**의 **Copy for AGENTS.md** 버튼을 누르면 볼트의 **새 링크 형식**에 맞춘 문구가 바로 복사됩니다.

```markdown
# Vault Instructions

This directory is an Obsidian Vault.

## Note & File References
- When referencing files inside the vault (notes, diagrams, PDFs, images), always use Obsidian wikilinks with the shortest note name, for example `[[Note Name]]`, `[[Note Name#Heading]]` or `[[Note Name|Alias]]`.
- For files outside the vault, print clean file paths.

## Editing Rules
- Do not modify anything inside `.obsidian/` unless explicitly asked.
- Preserve existing frontmatter, tags, and `[[wikilinks]]` when editing notes.
- Keep note edits minimal and focused on the requested change.
```

> 첫 번째 항목이 핵심이며, 나머지는 선택적인 안전 규칙입니다.

## 명령어 & 단축키

| 명령어 / 단축키 | 설명 |
| --- | --- |
| `Open Vault Terminal` | Open Behavior 설정에 따라 새 터미널 열기 |
| `Insert current note path to terminal` | 활성 노트의 셸 이스케이프된 경로 삽입 |
| `Send selected text to terminal` | 에디터 선택 영역을 터미널에 붙여넣기 |
| `Send current note content to terminal` | 활성 노트 전체 내용을 터미널에 붙여넣기 |
| `Capture terminal output to note` | 선택 영역 또는 최근 출력을 `vault-terminal` 코드블록으로 추가 |
| `Clear terminal` | 터미널 화면 지우기 (`⋮` 메뉴 또는 터미널 내 `Cmd/Ctrl + Shift + K`) |
| `Cmd/Ctrl + F` (터미널 내부) | 터미널 내 검색창 토글 (`⋮` 메뉴에도 있음) |

## 설치

### 커뮤니티 플러그인에서 설치 (권장)

1. Obsidian에서 **설정 > 커뮤니티 플러그인 > 탐색**을 엽니다.
2. **Vault Terminal**을 검색하거나 [커뮤니티 디렉토리 페이지](https://obsidian.md/plugins?id=vault-terminal-for-ai)에서 엽니다.
3. **설치** 후 **활성화**합니다.

### 수동 설치

1. 최신 릴리스에서 `main.js`, `styles.css`, `manifest.json` 3개 파일을 다운로드합니다 (또는 소스에서 직접 빌드).
2. `<볼트폴더>/.obsidian/plugins/vault-terminal-for-ai/` 경로에 넣습니다.
3. Obsidian을 재시작한 뒤 **설정 > 커뮤니티 플러그인**에서 **Vault Terminal**을 활성화합니다.

## 런타임 설정 (Runtime Setup)

Vault Terminal은 PTY 셸 세션을 띄울 때 가벼운 Python 헬퍼를 씁니다.

터미널을 시작할 수 없으면 **설정 > Vault Terminal > Runtime** 및 이 가이드를 여는 안내창이 표시됩니다.

Python 탐색 순서는 다음과 같습니다:

1. `설정 > Vault Terminal > Runtime > Python path` (기기별 저장)
2. `VAULT_TERMINAL_PYTHON` 환경변수
3. Windows: `python3`, `python`, `py` (`pywinpty` 확인 포함)
4. macOS: `python3`, `/opt/homebrew/bin/python3`, `/usr/local/bin/python3`
5. Linux: `python3`

### macOS

Obsidian 내부가 아니라 **Terminal** 앱에서 실행하세요.

1. Python 3 설치 여부를 확인합니다:
   ```sh
   python3 --version
   ```
2. 없다면 아래 명령으로 설치합니다:
   ```sh
   xcode-select --install
   # 또는
   brew install python
   ```
3. Obsidian을 다시 엽니다.

### Linux

Obsidian 내부가 아니라 시스템 **터미널**에서 실행하세요.

1. Python 3 설치 여부를 확인합니다:
   ```sh
   python3 --version
   ```
2. 없다면 배포판 패키지 관리자로 설치합니다:
   ```sh
   sudo apt install python3   # Debian / Ubuntu
   sudo dnf install python3   # Fedora
   sudo pacman -S python      # Arch
   ```
3. Obsidian을 다시 엽니다.

### Windows

Obsidian 내부가 아니라 **PowerShell**에서 실행하세요.

1. Python 3 설치 여부를 확인합니다:
   ```powershell
   python3 --version
   ```
2. 없다면 설치한 뒤 PowerShell을 다시 엽니다:
   ```powershell
   winget install Python.PythonInstallManager
   ```
   *(만약 [python.org](https://www.python.org/downloads/windows/) 설치 파일로 직접 설치한다면 설치 화면에서 **Add python.exe to PATH**를 꼭 체크하세요.)*
3. `pywinpty`를 설치합니다:
   ```powershell
   python3 -m pip install pywinpty
   ```
4. Obsidian을 다시 엽니다.

`py` 명령만 있는 구버전 Python(3.13 이하)을 사용하는 경우 **설정 > Vault Terminal > Runtime**의 **Python path**에 `py`를 입력하세요.

## 개발 (Development)

```sh
npm install
npm test          # TypeScript & Python 테스트 실행
npm run build     # 타입 체크 및 dist/ 빌드
npm run link-vault -- "/path/to/your/vault"
npm run pack      # 릴리스 zip 패키징
```

## 라이선스

[MIT](./LICENSE)

## 출처 & 오픈소스 고지

Vault Terminal은 아래 오픈소스 소프트웨어를 기반으로 만들어졌습니다. 전체 저작권 및 라이선스 전문은 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)에서 확인할 수 있습니다.

- **터미널 UI**: [xterm.js](https://github.com/xtermjs/xterm.js) 및 애드온 (MIT)
- **ANSI 렌더링 / 기기 ID**: [ansi_up](https://github.com/drudru/ansi_up), [node-machine-id](https://github.com/automation-stack/node-machine-id) (MIT)
- **Windows PTY**: [pywinpty](https://pypi.org/project/pywinpty/) (MIT, 별도 설치)
- **폰트**: 플러그인에 번들되지 않으며, 요청 시 [Nerd Fonts](https://github.com/ryanoasis/nerd-fonts), [Google Fonts](https://github.com/google/fonts), [Noto CJK](https://github.com/notofonts/noto-cjk), [Geist](https://github.com/vercel/geist-font), [D2Coding](https://github.com/naver/d2codingfont), [Galmuri](https://github.com/quiple/galmuri)에서 각 라이선스 하에 내려받습니다 (자세한 출처는 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) 참고).
- **컬러 프리셋**: MIT 라이선스 [iTerm2-Color-Schemes](https://github.com/mbadolato/iTerm2-Color-Schemes)의 값을 사용했으며, 테마별 원작자 정보는 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md#terminal-color-presets)에 표기되어 있습니다.
