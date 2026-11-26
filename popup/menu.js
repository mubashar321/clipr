import { clockTime } from "../lib/time.js";
import { FOREVER, isPaused, writeSettings } from "../store/settings.js";
import { h } from "../ui/dom.js";
import { icon } from "../ui/icons.js";

const PAUSES = [
  { label: "Pause for 15 minutes", ms: 15 * 60_000 },
  { label: "Pause for 1 hour", ms: 60 * 60_000 },
  { label: "Pause until I resume", ms: FOREVER },
];

function item(label, iconName, onClick, className = "") {
  return h("button", { type: "button", role: "menuitem", className: `menu-item ${className}`.trim(), onClick }, h("span", { html: icon(iconName, 16) }), h("span", {}, label));
}

export function pauseLabel(settings) {
  if (settings.pausedUntil === FOREVER) return "Saving is paused";
  return `Saving paused until ${clockTime(settings.pausedUntil)}`;
}

export function createMenu({ trigger, panel, getSettings, onClear }) {
  let confirming = false;

  function close() {
    panel.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    confirming = false;
  }

  function render() {
    const settings = getSettings();
    const paused = isPaused(settings);
    const pauseItems = paused
      ? [item("Resume saving", "play", () => writeSettings({ pausedUntil: 0 }).then(close))]
      : PAUSES.map((pause) =>
          item(pause.label, "pause", () => writeSettings({ pausedUntil: pause.ms === FOREVER ? FOREVER : Date.now() + pause.ms }).then(close)),
        );
    const clearItem = confirming
      ? item("Click again to clear (pinned stay)", "trash", () => onClear().then(close), "is-danger is-confirming")
      : item("Clear history…", "trash", (event) => {
          event.stopPropagation();
          confirming = true;
          render();
        }, "is-danger");
    panel.replaceChildren(
      ...pauseItems,
      h("div", { className: "menu-divider", role: "separator" }),
      clearItem,
      item("Settings", "settings", () => chrome.runtime.openOptionsPage()),
    );
  }

  function toggle() {
    if (!panel.hidden) return close();
    render();
    panel.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    panel.querySelector("button")?.focus();
  }

  trigger.addEventListener("click", (event) => {
    event.stopPropagation();
    toggle();
  });
  document.addEventListener("click", (event) => {
    if (!panel.hidden && !panel.contains(event.target)) close();
  });
  panel.addEventListener("keydown", (event) => {
    const buttons = [...panel.querySelectorAll("button")];
    const index = buttons.indexOf(document.activeElement);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      buttons[(index + step + buttons.length) % buttons.length]?.focus();
    }
    if (event.key === "Escape") {
      event.stopPropagation();
      close();
      trigger.focus();
    }
  });

  return { close, isOpen: () => !panel.hidden };
}
