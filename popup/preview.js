import { readImage } from "../store/history.js";
import { fullDate } from "../lib/time.js";
import { faviconUrl, formatBytes, h } from "../ui/dom.js";
import { icon } from "../ui/icons.js";
import { SECRET_LABEL } from "../lib/mask.js";
import { colorFormats } from "./color-formats.js";
import { secretView } from "./secret-view.js";

const KIND_TITLE = { text: "Text", link: "Link", code: "Code", color: "Colour", email: "Email", image: "Image" };

function stats(item) {
  if (item.kind === "secret") return "Hidden · copy to use it";
  if (item.kind === "image") return `${item.width} × ${item.height}${item.bytes ? ` · ${formatBytes(item.bytes)}` : ""}`;
  const words = item.text.trim().split(/\s+/).filter(Boolean).length;
  const lines = item.text.split("\n").length;
  return `${item.text.length.toLocaleString()} characters · ${words.toLocaleString()} word${words === 1 ? "" : "s"}${lines > 1 ? ` · ${lines} lines` : ""}`;
}

function iconButton(label, name, onClick, extra = "") {
  return h("button", { type: "button", className: `icon-button ${extra}`.trim(), "aria-label": label, title: label, onClick, html: icon(name, 17) });
}

function detailRow(label, value) {
  return h("div", { className: "detail" }, h("dt", {}, label), h("dd", {}, value));
}

function sourceLink(source) {
  if (!source?.url) return null;
  return h(
    "a",
    { className: "source-link", href: source.url, target: "_blank", rel: "noreferrer" },
    h("img", { src: faviconUrl(source.url, 16), alt: "", width: "14", height: "14" }),
    h("span", {}, source.title || source.host),
  );
}

async function body(item, onCopyText) {
  if (item.kind === "secret") return secretView(item);
  if (item.kind === "image") {
    const image = await readImage(item.id);
    return h("div", { className: "preview-media" }, h("img", { src: image ?? item.thumb, alt: item.text || "Copied image" }));
  }
  if (item.kind === "color") {
    return h(
      "div",
      { className: "preview-color" },
      h("div", { className: "color-hero", style: `--swatch:${item.text.trim()}` }),
      h(
        "div",
        { className: "color-formats" },
        ...colorFormats(item.text.trim()).map((format) =>
          h("button", { type: "button", className: "color-format", onClick: () => onCopyText(format.value) }, h("span", {}, format.label), h("code", {}, format.value), h("span", { className: "color-copy", html: icon("copy", 14) })),
        ),
      ),
    );
  }
  return h("pre", { className: `preview-text${item.kind === "code" ? " mono" : ""}`, tabindex: "0" }, item.text);
}

export function createPreview(sheet, { onClose, actions, onCopyText }) {
  let current = null;

  async function open(item) {
    current = item;
    const header = h(
      "div",
      { className: "sheet-header" },
      iconButton("Back", "back", onClose),
      h("div", { className: "sheet-title" }, h("strong", {}, item.kind === "secret" ? (SECRET_LABEL[item.secret] ?? "Password") : (KIND_TITLE[item.kind] ?? "Text")), h("span", {}, stats(item))),
      item.kind === "link" ? iconButton("Open link", "external", () => chrome.tabs.create({ url: item.url })) : null,
      iconButton(item.pinned ? "Unpin" : "Pin", item.pinned ? "pinned" : "pin", () => actions.togglePin(item), item.pinned ? "is-active" : ""),
      iconButton("Delete", "trash", () => {
        onClose();
        actions.remove([item]);
      }),
    );
    const details = h(
      "dl",
      { className: "details" },
      item.source ? detailRow("From", sourceLink(item.source)) : detailRow("From", item.origin === "watch" ? "Another app" : item.origin === "clipboard" ? "Your clipboard" : "Saved by you"),
      detailRow("Copied", fullDate(item.createdAt)),
      item.uses ? detailRow("Reused", `${item.uses} time${item.uses === 1 ? "" : "s"}`) : null,
    );
    const footer = h(
      "div",
      { className: "sheet-footer" },
      h("button", { type: "button", className: "primary-button", onClick: () => actions.copy(item) }, h("span", { html: icon("copy", 16) }), "Copy", h("kbd", {}, "↵")),
    );
    sheet.replaceChildren(header, h("div", { className: "sheet-body" }, await body(item, onCopyText), details), footer);
    sheet.hidden = false;
    requestAnimationFrame(() => sheet.classList.add("is-open"));
  }

  function close() {
    current = null;
    sheet.classList.remove("is-open");
    setTimeout(() => {
      if (!current) sheet.hidden = true;
    }, 220);
  }

  return { open, close, current: () => current };
}
