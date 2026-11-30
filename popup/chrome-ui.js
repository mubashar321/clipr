import { h, MOD_LABEL } from "../ui/dom.js";
import { icon, LOGO } from "../ui/icons.js";
import { pauseLabel } from "./menu.js";
import { FILTERS } from "./view.js";

const EMPTY_ART = `<svg viewBox="0 0 160 120" aria-hidden="true"><circle cx="80" cy="60" r="52" class="art-halo"/><g transform="translate(46 22) scale(3.1)"><path class="art-back" d="m20.5 13.47-1.5 4.51c-1.25 3.76-3.25 4.76-7.01 3.51l-4.51-1.5c-2.27-.75-3.53-1.79-3.89-3.31.76.54 1.8.9 3.15 1.11l4.69.74c3.91.61 5.72-.71 6.34-4.62l.73-4.69c.12-.77.17-1.46.13-2.07 2.39 1.27 2.91 3.19 1.87 6.32Z"/><path class="art-front" d="M13.89 2.88 9.2 2.14C5.29 1.53 3.48 2.85 2.86 6.76l-.74 4.69c-.4 2.56.02 4.22 1.47 5.23.76.54 1.8.9 3.15 1.11l4.69.74c3.91.61 5.72-.71 6.34-4.62l.73-4.69c.12-.77.17-1.46.13-2.07-.13-2.5-1.6-3.78-4.74-4.27Z"/><circle cx="8.24" cy="7.24" r="2.11" class="art-dot"/></g><path class="art-spark" d="M128 22l2.2 5.8L136 30l-5.8 2.2L128 38l-2.2-5.8L120 30l5.8-2.2Z"/><path class="art-spark art-spark-soft" d="M30 84l1.4 3.6L35 89l-3.6 1.4L30 94l-1.4-3.6L25 89l3.6-1.4Z"/></svg>`;

export function paintStatic() {
  document.getElementById("brand-mark").innerHTML = LOGO;
  document.getElementById("menu-trigger").innerHTML = icon("more", 18);
  document.getElementById("open-settings").innerHTML = icon("settings", 18);
  document.getElementById("search-icon").innerHTML = icon("search", 17);
  document.getElementById("hints").replaceChildren(
    ...[
      ["↑↓", "Navigate"],
      ["↵", "Copy"],
      ["→", "Preview"],
      [`${MOD_LABEL} P`, "Pin"],
    ].map(([key, label]) => h("span", { className: "hint" }, h("kbd", {}, key), label)),
  );
}

export function renderFilters(container, counts, active, onPick) {
  const visible = FILTERS.filter((filter) => filter.id === "all" || filter.id === active || counts[filter.id] > 0);
  container.replaceChildren(
    ...visible.map((filter) =>
      h(
        "button",
        {
          type: "button",
          className: `chip${filter.id === active ? " is-active" : ""}`,
          "aria-pressed": String(filter.id === active),
          onClick: () => onPick(filter.id),
        },
        filter.label,
        filter.id === "all" ? null : h("span", { className: "chip-count" }, counts[filter.id]),
      ),
    ),
  );
}

export function renderBanner(banner, settings, paused, onResume) {
  banner.hidden = !paused;
  if (!paused) return;
  banner.replaceChildren(
    h("span", { className: "banner-icon", html: icon("pause", 15) }),
    h("span", { className: "banner-text" }, pauseLabel(settings)),
    h("button", { type: "button", className: "banner-action", onClick: onResume }, "Resume"),
  );
}

function shortcutTip(keys) {
  if (!keys.length) return null;
  const parts = keys.flatMap((key, index) => (index ? ["+", h("kbd", {}, key)] : [h("kbd", {}, key)]));
  return h("p", { className: "empty-tip" }, ...parts, " opens Clipr from any tab");
}

export function renderEmpty(empty, { total, visible, query, paused, shortcut }) {
  if (visible > 0) {
    empty.hidden = true;
    return;
  }
  const searching = Boolean(query.trim());
  const title = searching ? `No matches for “${query.trim()}”` : total === 0 ? "Copy anything. It lands here." : "Nothing here yet";
  const body = searching
    ? "Try fewer words, or search a site name like “github”."
    : total === 0
      ? paused
        ? "Saving is paused. Resume it from the menu to start collecting."
        : "Text, links, code, colours and images you copy are saved automatically — private to this device."
      : "Items of this type will show up as you copy them.";
  empty.replaceChildren(
    h("div", { className: "empty-art", html: EMPTY_ART }),
    h("h2", {}, title),
    h("p", {}, body),
    total === 0 && !searching ? shortcutTip(shortcut ?? []) : null,
  );
  empty.hidden = false;
}
