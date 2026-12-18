import { execFileSync } from "child_process";
import esbuild from "esbuild";
import fs from "fs";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";
import { createPythonHelpersPlugin } from "./python-helpers-plugin.mjs";

const repoRoot = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const testsDir = path.join(repoRoot, "tests");

const tsTests = fs.existsSync(testsDir)
  ? fs
      .readdirSync(testsDir)
      .filter((f) => f.endsWith(".test.ts"))
      .map((f) => path.join(testsDir, f))
  : [];

if (tsTests.length > 0) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "vt-tests-"));
  const obsidianStubPlugin = {
    name: "obsidian-stub",
    setup(build) {
      build.onResolve({ filter: /^electron$/ }, () => ({
        path: "electron",
        namespace: "electron-stub",
      }));
      build.onLoad({ filter: /.*/, namespace: "electron-stub" }, () => ({
        contents: `
          module.exports = {
            shell: { openExternal: async () => {}, openPath: async () => "" },
            webUtils: undefined,
          };
        `,
        loader: "js",
      }));
      build.onResolve({ filter: /^obsidian$/ }, () => ({
        path: "obsidian",
        namespace: "obsidian-stub",
      }));
      build.onLoad({ filter: /.*/, namespace: "obsidian-stub" }, () => ({
        contents: `
          module.exports = {
            Platform: { isMobileApp: false },
            Notice: class Notice {},
            Modal: class Modal {},
            Setting: class Setting {},
            FileSystemAdapter: class FileSystemAdapter {},
            requestUrl: async () => ({ arrayBuffer: new ArrayBuffer(0) }),
          };
        `,
        loader: "js",
      }));
    },
  };

  try {
    await esbuild.build({
      entryPoints: tsTests,
      outdir: tmpDir,
      bundle: true,
      platform: "node",
      format: "cjs",
      target: "node18",
      plugins: [obsidianStubPlugin, createPythonHelpersPlugin(path.join(repoRoot, "python"))],
      outExtension: { ".js": ".cjs" },
      logLevel: "silent",
    });

    const builtFiles = fs
      .readdirSync(tmpDir)
      .filter((f) => f.endsWith(".cjs"))
      .map((f) => path.join(tmpDir, f));

    execFileSync(process.execPath, ["--test", ...builtFiles], { stdio: "inherit" });
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

const pyTestsDir = path.join(testsDir, "python");
if (fs.existsSync(pyTestsDir)) {
  const pythonCmd = process.platform === "win32" ? "python" : "python3";
  execFileSync(pythonCmd, ["-m", "unittest", "discover", "-s", pyTestsDir, "-v"], {
    cwd: repoRoot,
    stdio: "inherit",
  });
}
