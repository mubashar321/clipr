import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { validate } from "./validate.mjs";
import { zip } from "./zip.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const EXCLUDED_DIRS = new Set(["tests", "scripts", "dist", "node_modules", "store-assets", "docs"]);
const EXCLUDED_FILES = new Set(["package.json", "package-lock.json", "eslint.config.js", "icons/icon.svg", "icons/clipboard.svg", "README.md"]);

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.name.startsWith(".")) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!EXCLUDED_DIRS.has(entry.name)) yield* walk(path);
    } else if (entry.isFile() && !entry.name.endsWith(".map")) {
      yield path;
    }
  }
}

const files = [...walk(root)]
  .map((path) => relative(root, path).split(sep).join("/"))
  .filter((file) => !EXCLUDED_FILES.has(file));

const { manifest, problems } = validate(root, files);
if (problems.length) {
  console.error(`Clipr is not ready for the Chrome Web Store:\n${problems.map((problem) => `  • ${problem}`).join("\n")}`);
  process.exit(1);
}

const outDir = join(root, "dist");
const outFile = join(outDir, `clipr-${manifest.version}.zip`);
mkdirSync(outDir, { recursive: true });
rmSync(outFile, { force: true });
writeFileSync(outFile, zip(new Map(files.map((file) => [file, readFileSync(join(root, file))]))));

const kilobytes = Math.round(statSync(outFile).size / 1024);
console.log(`Packaged ${files.length} files → dist/clipr-${manifest.version}.zip (${kilobytes} KB)`);
console.log(`Permissions: ${manifest.permissions.join(", ")}; hosts: ${(manifest.host_permissions ?? []).join(", ")}`);
