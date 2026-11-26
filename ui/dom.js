export function h(tag, props = {}, ...children) {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value == null || value === false) continue;
    if (key === "className") element.className = value;
    else if (key === "html") element.innerHTML = value;
    else if (key === "dataset") Object.assign(element.dataset, value);
    else if (key.startsWith("on")) element.addEventListener(key.slice(2).toLowerCase(), value);
    else element.setAttribute(key, value === true ? "" : String(value));
  }
  for (const child of children.flat()) {
    if (child == null || child === false) continue;
    element.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return element;
}

export function highlighted(text, ranges) {
  const fragment = document.createDocumentFragment();
  let cursor = 0;
  for (const [start, end] of ranges) {
    if (start < cursor || start >= text.length) continue;
    fragment.append(text.slice(cursor, start), h("mark", {}, text.slice(start, Math.min(end, text.length))));
    cursor = Math.min(end, text.length);
  }
  fragment.append(text.slice(cursor));
  return fragment;
}

export function snippet(text, ranges, lead = 60, length = 400) {
  const first = ranges[0]?.[0] ?? 0;
  const start = first > lead + 20 ? first - lead : 0;
  const prefix = start > 0 ? "…" : "";
  const body = text.slice(start, start + length);
  const shifted = ranges
    .map(([from, to]) => [from - start + prefix.length, to - start + prefix.length])
    .filter(([from]) => from >= prefix.length && from < body.length + prefix.length);
  return { text: prefix + body, ranges: shifted };
}

export const IS_MAC = /mac/i.test(navigator.userAgentData?.platform ?? navigator.platform ?? "");
export const MOD_LABEL = IS_MAC ? "⌘" : "Ctrl";

export function hasMod(event) {
  return IS_MAC ? event.metaKey : event.ctrlKey;
}

export async function send(type, data = {}) {
  const reply = await chrome.runtime.sendMessage({ type, ...data });
  if (!reply?.ok) throw new Error(reply?.error ?? "Clipr could not finish that.");
  return reply.value;
}

export function prefersReducedMotion() {
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function formatBytes(bytes) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function faviconUrl(pageUrl, size = 32) {
  const url = new URL(chrome.runtime.getURL("/_favicon/"));
  url.searchParams.set("pageUrl", pageUrl);
  url.searchParams.set("size", String(size));
  return url.href;
}
