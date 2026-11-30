import { clockTime } from "../lib/time.js";
import { FOREVER, HISTORY_SIZES, applyTheme, isPaused, readSettings, writeSettings } from "../store/settings.js";
import { h } from "../ui/dom.js";
import { LOGO } from "../ui/icons.js";
import { button, card, segmented, settingRow, switchControl } from "./controls.js";
import { openShortcut, shortcutKeys } from "../lib/shortcut.js";
import { clearEverything, exportHistory, storageSummary, watchItems } from "./data.js";
import { ignoredSites } from "./ignored-sites.js";

function toggle(settings, key, title, description) {
  return settingRow({ title, description, control: switchControl({ label: title, checked: settings[key], onChange: (value) => writeSettings({ [key]: value }) }) });
}

function pauseRow(settings) {
  const paused = isPaused(settings);
  const description = !paused
    ? "Clipr is saving what you copy."
    : settings.pausedUntil === FOREVER
      ? "Paused until you resume."
      : `Paused until ${clockTime(settings.pausedUntil)}.`;
  const control = paused
    ? button({ label: "Resume", iconName: "play", tone: "primary", onClick: () => writeSettings({ pausedUntil: 0 }).then(paint) })
    : button({ label: "Pause for 1 hour", iconName: "pause", onClick: () => writeSettings({ pausedUntil: Date.now() + 3_600_000 }).then(paint) });
  return settingRow({ title: paused ? "Saving is paused" : "Saving is on", description, control });
}

function savingCard(settings) {
  return card({
    iconName: "sparkle",
    title: "Saving",
    subtitle: "What Clipr keeps, and when.",
    children: [
      pauseRow(settings),
      toggle(settings, "capture", "Save copies automatically", "Anything you copy — on a web page, in another app, or a screenshot — is added to your history while Chrome is open."),
      toggle(settings, "readOnOpen", "Add what's on your clipboard when Clipr opens", "Also catches anything copied while Chrome was closed."),
      toggle(settings, "captureIncognito", "Save in incognito windows", "Clipr also needs “Allow in Incognito” turned on in chrome://extensions."),
    ],
  });
}

function privacyCard(settings) {
  return card({
    iconName: "shield",
    title: "Privacy",
    subtitle: "Everything stays on this device. Nothing is ever sent to TribeAWL or anyone else.",
    children: [
      toggle(settings, "skipSecrets", "Skip passwords, card numbers and keys", "Skips anything copied from a password field, and text that looks like a password, card number or API key. Turn off to save them hidden, like $Tri••••••, and copy them with one click."),
      settingRow({ title: "Ignored sites", description: "Copies on these sites are never saved. Subdomains are included.", control: null }),
      ignoredSites(settings),
    ],
  });
}

function historyCard(settings) {
  return card({
    iconName: "text",
    title: "History & appearance",
    children: [
      settingRow({
        title: "Keep the last",
        description: "Older items drop off automatically. Pinned items are always kept.",
        control: segmented({ label: "History size", value: settings.historySize, options: HISTORY_SIZES.map((size) => ({ value: size, label: String(size) })), onChange: (value) => writeSettings({ historySize: value }) }),
      }),
      toggle(settings, "closeAfterCopy", "Close Clipr after copying", "Hold Shift while copying to keep it open."),
      settingRow({
        title: "Theme",
        control: segmented({
          label: "Theme",
          value: settings.theme,
          options: [{ value: "system", label: "System" }, { value: "light", label: "Light" }, { value: "dark", label: "Dark" }],
          onChange: (value) => writeSettings({ theme: value }).then(() => applyTheme(value)),
        }),
      }),
    ],
  });
}

async function shortcutCard() {
  const keys = shortcutKeys(await openShortcut());
  return card({
    iconName: "keyboard",
    title: "Keyboard shortcut",
    children: [
      settingRow({
        title: keys.length ? h("span", { className: "shortcut-keys" }, ...keys.map((key) => h("kbd", {}, key))) : "No shortcut set",
        description: "Opens Clipr from any tab.",
        control: button({ label: "Change", onClick: () => chrome.tabs.create({ url: "chrome://extensions/shortcuts" }) }),
      }),
    ],
  });
}

async function dataCard() {
  const summary = await storageSummary();
  let confirming = false;
  const clear = button({
    label: "Delete everything",
    iconName: "trash",
    tone: "danger",
    onClick: async () => {
      if (!confirming) {
        confirming = true;
        clear.lastChild.textContent = "Click again to delete all, pinned too";
        return;
      }
      await clearEverything();
      paint();
    },
  });
  return card({
    iconName: "download",
    title: "Your data",
    subtitle: `${summary.total} item${summary.total === 1 ? "" : "s"}${summary.pinned ? ` · ${summary.pinned} pinned` : ""} · ${summary.size} on this device`,
    children: [
      settingRow({ title: "Export history", description: "Download everything as a JSON file.", control: button({ label: "Export", iconName: "download", onClick: exportHistory }) }),
      settingRow({ title: "Delete history", description: "Removes every item, including pinned ones. This can't be undone.", control: clear }),
    ],
  });
}

async function paint() {
  const settings = await readSettings();
  applyTheme(settings.theme);
  const main = document.getElementById("cards");
  main.replaceChildren(savingCard(settings), privacyCard(settings), historyCard(settings), await shortcutCard(), await dataCard());
}

async function refreshData() {
  const current = document.querySelector("#cards > .card:last-child");
  if (current) current.replaceWith(await dataCard());
}

document.getElementById("brand-mark").innerHTML = LOGO;
document.getElementById("version").textContent = `Version ${chrome.runtime.getManifest().version}`;
watchItems(refreshData);
paint();
