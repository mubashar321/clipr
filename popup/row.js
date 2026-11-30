import { maskSecret, SECRET_LABEL } from "../lib/mask.js";
import { relativeTime } from "../lib/time.js";
import { faviconUrl, formatBytes, h, highlighted, MOD_LABEL, snippet } from "../ui/dom.js";
import { icon, KIND_ICON } from "../ui/icons.js";

const ORIGIN_LABEL = { clipboard: "From clipboard", watch: "Another app" };
const KIND_LABEL = { text: "Text", link: "Link", code: "Code", color: "Colour", email: "Email", image: "Image" };

function tile(item) {
  if (item.kind === "color") {
    return h("div", { className: "tile tile-swatch" }, h("span", { className: "swatch", style: `--swatch:${item.text.trim()}` }));
  }
  if (item.kind === "image" && item.thumb) {
    return h("div", { className: "tile tile-thumb" }, h("img", { src: item.thumb, alt: "", loading: "lazy", draggable: "false" }));
  }
  if (item.kind === "link") {
    return h(
      "div",
      { className: "tile tile-favicon" },
      h("img", { src: faviconUrl(item.url ?? item.text), alt: "", draggable: "false" }),
    );
  }
  return h("div", { className: `tile tile-${item.kind}`, html: icon(KIND_ICON[item.kind] ?? "text", 17) });
}

function prettyLink(item) {
  try {
    const url = new URL(item.url ?? item.text);
    const rest = `${url.pathname === "/" ? "" : url.pathname}${url.search}${url.hash}`;
    return [h("span", { className: "url-host" }, url.hostname.replace(/^www\./, "")), h("span", { className: "url-path" }, rest)];
  } catch {
    return [item.text];
  }
}

function kindLabel(item) {
  return item.kind === "secret" ? (SECRET_LABEL[item.secret] ?? "Password") : (KIND_LABEL[item.kind] ?? "Text");
}

function content(item, ranges) {
  if (item.kind === "secret") return h("div", { className: "content mono content-secret" }, maskSecret(item.text, item.secret));
  if (item.kind === "image") {
    const name = item.text?.trim() || item.source?.title || "Screenshot";
    return h("div", { className: "content" }, name, h("span", { className: "content-sub" }, ` · ${item.width} × ${item.height}`));
  }
  if (item.kind === "link" && ranges.length === 0) return h("div", { className: "content content-link" }, ...prettyLink(item));
  const clipped = snippet(item.text.replace(/\s*\n\s*/g, item.kind === "code" ? "\n" : " ⏎ "), ranges);
  const mono = item.kind === "code" || item.kind === "color";
  return h("div", { className: `content${mono ? " mono" : ""}` }, highlighted(clipped.text, clipped.ranges));
}

function meta(item, now) {
  const where = item.source?.host ?? ORIGIN_LABEL[item.origin] ?? "Saved";
  const parts = [kindLabel(item), where];
  if (item.kind === "image" && item.bytes) parts.push(formatBytes(item.bytes));
  parts.push(relativeTime(item.createdAt, now));
  return h("div", { className: "meta" }, ...parts.map((part) => h("span", {}, part)));
}

function actionButton(action, label, iconName) {
  return h("button", { type: "button", className: "row-action", dataset: { action }, "aria-label": label, title: label, tabindex: "-1", html: icon(iconName, 16) });
}

export function rowSignature(entry, index, selected, minute) {
  const { item, ranges } = entry;
  return [item.id, item.createdAt, item.pinned, index, selected, minute, ranges.flat().join(",")].join("|");
}

export function fillRow(element, entry, { index, selected, now }) {
  const { item, ranges } = entry;
  element.className = `row kind-${item.kind}${item.pinned ? " is-pinned" : ""}${selected ? " is-selected" : ""}`;
  element.setAttribute("aria-selected", String(selected));
  const spoken = item.kind === "secret" ? "hidden" : (item.text || "Image").slice(0, 120);
  element.setAttribute("aria-label", `${kindLabel(item)}: ${spoken}`);
  const shortcut = index < 9 ? h("kbd", { className: "shortcut" }, `${MOD_LABEL === "⌘" ? "⌘" : "Ctrl+"}${index + 1}`) : null;
  element.replaceChildren(
    tile(item),
    h("div", { className: "body" }, content(item, ranges), meta(item, now)),
    h(
      "div",
      { className: "side" },
      item.pinned ? h("span", { className: "pin-badge", html: icon("pinned", 14), title: "Pinned" }) : null,
      shortcut,
      h(
        "div",
        { className: "row-actions" },
        actionButton("pin", item.pinned ? "Unpin" : "Pin", item.pinned ? "pinned" : "pin"),
        actionButton("preview", "Preview", "eye"),
        actionButton("delete", "Delete", "trash"),
      ),
    ),
    h("div", { className: "copied", "aria-hidden": "true", html: `${icon("check", 16)}<span>Copied</span>` }),
  );
}

export function createRowElement(id) {
  return h("div", { role: "option", id: `row-${id}`, dataset: { id } });
}
