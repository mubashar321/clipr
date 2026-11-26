import { existsSync, readFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";

const REMOTE_CODE = [
  { pattern: /\bimport\s[^;]*?from\s+["']https?:/, reason: "imports code from the internet" },
  { pattern: /\bimport\(\s*["']https?:/, reason: "loads code from the internet" },
  { pattern: /\bimportScripts\s*\(/, reason: "uses importScripts" },
  { pattern: /\beval\s*\(/, reason: "uses eval" },
  { pattern: /\bnew\s+Function\s*\(/, reason: "uses new Function" },
  { pattern: /<script[^>]+src=["']https?:/i, reason: "loads a remote script" },
  { pattern: /@import\s+(?:url\()?["']?https?:/i, reason: "imports remote CSS" },
  { pattern: /url\(\s*["']?https?:/i, reason: "loads a remote asset in CSS" },
];

const LIMITS = { name: 75, short_name: 12, description: 132 };

function message(root, manifest, value) {
  const match = /^__MSG_(\w+)__$/.exec(value ?? "");
  if (!match) return value;
  const messages = JSON.parse(readFileSync(join(root, "_locales", manifest.default_locale, "messages.json"), "utf8"));
  return messages[match[1]]?.message;
}

function pngSize(path) {
  const bytes = readFileSync(path);
  if (bytes.toString("ascii", 1, 4) !== "PNG") return null;
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

function referencedFiles(manifest) {
  const files = new Set([manifest.background?.service_worker, manifest.action?.default_popup, manifest.options_ui?.page]);
  for (const script of manifest.content_scripts ?? []) for (const file of [...(script.js ?? []), ...(script.css ?? [])]) files.add(file);
  for (const path of Object.values(manifest.icons ?? {})) files.add(path);
  for (const path of Object.values(manifest.action?.default_icon ?? {})) files.add(path);
  files.delete(undefined);
  return [...files];
}

function localReferences(file, text) {
  const references = [];
  const patterns = file.endsWith(".html")
    ? [/<script[^>]+src=["']([^"']+)["']/g, /<link[^>]+href=["']([^"']+)["']/g]
    : file.endsWith(".css")
      ? [/url\(\s*["']?([^"')]+)["']?\s*\)/g]
      : [/\bfrom\s+["'](\.{1,2}\/[^"']+)["']/g, /\bimport\(\s*["'](\.{1,2}\/[^"']+)["']/g];
  for (const pattern of patterns) for (const match of text.matchAll(pattern)) references.push(match[1]);
  return references.filter((reference) => !/^(?:https?:|data:|chrome:|#)/.test(reference));
}

function checkManifest(root, manifest, problems) {
  if (manifest.manifest_version !== 3) problems.push("manifest_version must be 3");
  if ("key" in manifest) problems.push("remove the \"key\" field before uploading; the store assigns the ID");
  if ("update_url" in manifest) problems.push("remove \"update_url\"; the store manages updates");
  if (!/^\d+(?:\.\d+){0,3}$/.test(manifest.version) || manifest.version.split(".").some((part) => Number(part) > 65535)) {
    problems.push(`version "${manifest.version}" is not a valid store version`);
  }
  for (const [field, limit] of Object.entries(LIMITS)) {
    const value = message(root, manifest, manifest[field]);
    if (field !== "short_name" && !value) problems.push(`${field} is missing`);
    if (value && value.length > limit) problems.push(`${field} is ${value.length} characters; the store allows ${limit}`);
  }
  if (!manifest.icons?.["128"]) problems.push("a 128×128 icon is required");
}

function checkIcons(root, manifest, problems) {
  for (const [size, path] of Object.entries({ ...manifest.icons, ...manifest.action?.default_icon })) {
    const full = join(root, path);
    if (!existsSync(full)) continue;
    const actual = pngSize(full);
    if (!actual) problems.push(`${path} is not a PNG`);
    else if (actual.width !== Number(size) || actual.height !== Number(size)) {
      problems.push(`${path} is ${actual.width}×${actual.height}, expected ${size}×${size}`);
    }
  }
}

export function validate(root, files) {
  const problems = [];
  const manifest = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));
  checkManifest(root, manifest, problems);
  checkIcons(root, manifest, problems);
  const packaged = new Set(files);
  for (const file of referencedFiles(manifest)) if (!packaged.has(file)) problems.push(`manifest points to ${file}, which is not in the package`);
  for (const file of files.filter((name) => /\.(?:js|mjs|html|css)$/.test(name))) {
    const text = readFileSync(join(root, file), "utf8");
    for (const rule of REMOTE_CODE) if (rule.pattern.test(text)) problems.push(`${file} ${rule.reason}`);
    for (const reference of localReferences(file, text)) {
      const target = normalize(join(dirname(file), reference.split(/[?#]/)[0])).replace(/\\/g, "/");
      if (!packaged.has(target)) problems.push(`${file} refers to ${reference}, which is not in the package`);
    }
  }
  return { manifest, problems };
}
