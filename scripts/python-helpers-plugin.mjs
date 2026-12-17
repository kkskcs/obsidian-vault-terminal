import fs from "fs";
import path from "path";

function collectPythonFiles(rootDir, currentDir = rootDir, acc = {}) {
	for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
		if (entry.name === "__pycache__" || entry.name.startsWith(".")) continue;
		const fullPath = path.join(currentDir, entry.name);
		if (entry.isDirectory()) {
			collectPythonFiles(rootDir, fullPath, acc);
		} else if (entry.isFile() && entry.name.endsWith(".py")) {
			const relPath = path.relative(rootDir, fullPath).split(path.sep).join("/");
			acc[relPath] = fs.readFileSync(fullPath, "utf8");
		}
	}
	return acc;
}

export function createPythonHelpersPlugin(pythonRootDir) {
	return {
		name: "embed-python-helpers",
		setup(build) {
			build.onResolve({ filter: /^virtual:python-helpers$/ }, () => ({
				path: "virtual:python-helpers",
				namespace: "python-helpers",
			}));
			build.onLoad({ filter: /.*/, namespace: "python-helpers" }, () => {
				const files = fs.existsSync(pythonRootDir)
					? collectPythonFiles(pythonRootDir)
					: {};
				return {
					contents: `export default ${JSON.stringify(files)};`,
					loader: "js",
				};
			});
		},
	};
}
