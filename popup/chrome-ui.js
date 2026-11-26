import { h, MOD_LABEL } from "../ui/dom.js";
import { icon, LOGO } from "../ui/icons.js";
import { pauseLabel } from "./menu.js";
import { FILTERS } from "./view.js";

const EMPTY_ART = `<svg viewBox="0 0 160 120" aria-hidden="true"><rect x="30" y="34" width="100" height="62" rx="14" class="art-back"/><rect x="22" y="24" width="100" height="62" rx="14" class="art-mid"/><rect x="14" y="14" width="100" height="62" rx="14" class="art-front"/><rect x="28" y="32" width="52" height="7" rx="3.5" class="art-line"/><rect x="28" y="46" width="72" height="7" rx="3.5" class="art-line-soft"/><rect x="28" y="60" width="38" height="7" rx="3.5" class="art-line-soft"/><circle cx="128" cy="92" r="16" class="art-badge"/><path d="m121 92 5 5 9-10" class="art-check"/></svg>`;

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
