import { lstat, readFile, readdir, rename, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";

const [root, neutralRoot, ...sourceRoots] = process.argv.slice(2);

if (!root || !neutralRoot || sourceRoots.length === 0) {
  throw new Error(
    "Usage: node sanitize_standalone_paths.mjs <standalone-root> <neutral-root> <source-root> [...]",
  );
}

const textExtensions = new Set([
  ".css",
  ".html",
  ".js",
  ".json",
  ".map",
  ".mjs",
  ".txt",
]);

const changedFiles = [];

async function sanitizeDirectory(directory) {
  const entries = await readdir(directory, { withFileTypes: true });

  for (const entry of entries) {
    const path = join(directory, entry.name);

    if (entry.isDirectory()) {
      await sanitizeDirectory(path);
      continue;
    }

    const metadata = await lstat(path);
    if (!metadata.isFile() || !textExtensions.has(extname(entry.name))) continue;

    const input = await readFile(path, "utf8");
    let output = input;
    for (const sourceRoot of sourceRoots) {
      output = output.replaceAll(sourceRoot, neutralRoot);
    }

    if (output === input) continue;

    const temporaryPath = `${path}.path-clean.tmp`;
    await writeFile(temporaryPath, output, { mode: metadata.mode });
    await rename(temporaryPath, path);
    changedFiles.push(path);
  }
}

await sanitizeDirectory(root);

for (const path of changedFiles) process.stdout.write(`${path}\n`);
process.stdout.write(`changed=${changedFiles.length}\n`);
