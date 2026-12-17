# Third-Party Notices

Vault Terminal itself is released under the [MIT License](./LICENSE).
It bundles or references the third-party software listed below.

## Bundled libraries (included in `main.js` and `styles.css`)

All of the following are licensed under the MIT License (full text at the end of this section).

| Package | Copyright | Source |
| --- | --- | --- |
| `@xterm/xterm` | Copyright (c) 2017-2019, The xterm.js authors; Copyright (c) 2014-2016, SourceLair Private Company; Copyright (c) 2012-2013, Christopher Jeffrey | https://github.com/xtermjs/xterm.js |
| `@xterm/addon-fit` | Copyright (c) 2019, The xterm.js authors | https://github.com/xtermjs/xterm.js/tree/master/addons/addon-fit |
| `@xterm/addon-search` | Copyright (c) 2017, The xterm.js authors | https://github.com/xtermjs/xterm.js/tree/master/addons/addon-search |
| `@xterm/addon-serialize` | Copyright (c) The xterm.js authors | https://github.com/xtermjs/xterm.js/tree/master/addons/addon-serialize |
| `@xterm/addon-unicode11` | Copyright (c) 2019, The xterm.js authors | https://github.com/xtermjs/xterm.js/tree/master/addons/addon-unicode11 |
| `@xterm/addon-web-links` | Copyright (c) 2017, The xterm.js authors | https://github.com/xtermjs/xterm.js/tree/master/addons/addon-web-links |
| `@xterm/addon-webgl` | Copyright (c) 2018, The xterm.js authors | https://github.com/xtermjs/xterm.js/tree/master/addons/addon-webgl |
| `ansi_up` | Copyright (c) 2011 github.com/drudru | https://github.com/drudru/ansi_up |
| `node-machine-id` | Copyright (c) 2016 Aleksandr Komlev | https://github.com/automation-stack/node-machine-id |

Legal comments from these packages are also preserved at the end of `main.js`.

### MIT License

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Not bundled (installed or downloaded separately)

- **`pywinpty`** (MIT): installed by the user on Windows with `pip`. https://pypi.org/project/pywinpty/
- **Fonts** are **not** shipped with the plugin. When you pick one in **Settings > Vault Terminal > General**, it is downloaded from the upstream repositories below and stored in the plugin folder. Each font stays under its own license; check the upstream repository for the exact terms.
  - Nerd Fonts patched fonts (JetBrains Mono, Fira Code, Cascadia Code / Caskaydia Cove, Meslo LG S, Hack): https://github.com/ryanoasis/nerd-fonts
  - IBM Plex Mono, Nanum Gothic Coding: https://github.com/google/fonts
