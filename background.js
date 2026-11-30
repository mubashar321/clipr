import { flashBadge, setRestingBadge } from "./background/badge.js";
import { capture, rememberDismissed } from "./background/capture.js";
import { focusedTab, rememberPageCopy, suppressWatch } from "./background/focused-tab.js";
import { injectIntoOpenTabs } from "./background/inject.js";
import { createMenus, handleMenuClick } from "./background/menus.js";
import { syncWatcher } from "./background/watcher.js";
import { openShortcut } from "./lib/shortcut.js";
import { clearHistory, markUsed, removeItems, reprune, restoreItems, updateItem } from "./store/history.js";
import { FOREVER, SETTINGS_KEY, isPaused, readSettings, withDefaults } from "./store/settings.js";

const PAUSE_ALARM = "clipr:resume";
const WATCH_ALARM = "clipr:watch";
const EXTENSION_PAGE = chrome.runtime.getURL("");

function fromExtensionPage(sender) {
  return sender.id === chrome.runtime.id && typeof sender.url === "string" && sender.url.startsWith(EXTENSION_PAGE) && !sender.tab?.url?.startsWith("http");
}

async function onPageCopy(payload, sender) {
  if (typeof payload?.text === "string") rememberPageCopy(payload.text);
  if (payload?.secretField && (await readSettings()).skipSecrets) {
    suppressWatch();
    return { saved: false, reason: "secret-field" };
  }
  const result = await capture({ text: payload?.text, image: payload?.image, secretField: Boolean(payload?.secretField), origin: "copy" }, sender);
  if (result.added) flashBadge("ok");
  return result;
}

async function onWatched(payload) {
  const tab = await focusedTab();
  const sender = tab ? { tab, url: tab.url } : null;
  const result = await capture({ text: payload?.text, image: payload?.image, origin: "watch" }, sender);
  if (result.added) flashBadge("ok");
  return result;
}

async function handleExtensionMessage(message) {
  const settings = await readSettings();
  switch (message.type) {
    case "clipr:capture":
      return capture({ ...message.payload, origin: message.payload?.origin === "menu" ? "menu" : "clipboard" }, null);
    case "clipr:watched":
      return onWatched(message.payload);
    case "clipr:used":
      suppressWatch();
      return markUsed(message.id, settings.historySize);
    case "clipr:update":
      return updateItem(message.id, { pinned: Boolean(message.patch?.pinned) }, settings.historySize);
    case "clipr:remove": {
      const removed = await removeItems(message.ids ?? []);
      await rememberDismissed(removed.map((entry) => entry.item.sig));
      return removed;
    }
    case "clipr:restore":
      return restoreItems(message.removed ?? [], settings.historySize);
    case "clipr:clear":
      return clearHistory({ keepPinned: message.keepPinned !== false });
    default:
      return null;
  }
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id !== chrome.runtime.id || typeof message?.type !== "string") return false;
  const task = fromExtensionPage(sender)
    ? handleExtensionMessage(message)
    : message.type === "clipr:copied"
      ? onPageCopy(message.payload, sender)
      : null;
  if (!task) return false;
  task.then(
    (value) => reply({ ok: true, value }),
    (error) => reply({ ok: false, error: String(error?.message ?? error) }),
  );
  return true;
});

async function syncPauseState(settings) {
  const paused = isPaused(settings);
  syncWatcher(settings);
  setRestingBadge(paused ? "paused" : "");
  await chrome.alarms.clear(PAUSE_ALARM);
  if (paused && settings.pausedUntil !== FOREVER) chrome.alarms.create(PAUSE_ALARM, { when: settings.pausedUntil });
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local" || !changes[SETTINGS_KEY]) return;
  const next = withDefaults(changes[SETTINGS_KEY].newValue);
  const previous = withDefaults(changes[SETTINGS_KEY].oldValue);
  if (next.historySize < previous.historySize) reprune(next.historySize);
  if (next.pausedUntil !== previous.pausedUntil) syncPauseState(next);
  else if (next.capture !== previous.capture) syncWatcher(next);
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === PAUSE_ALARM) syncPauseState(await readSettings());
  if (alarm.name === WATCH_ALARM) syncWatcher(await readSettings());
});

chrome.contextMenus.onClicked.addListener(handleMenuClick);

chrome.idle.setDetectionInterval(60);
chrome.idle.onStateChanged.addListener(async (state) => {
  if (state === "active") syncWatcher(await readSettings());
  else syncWatcher({ capture: false, pausedUntil: 0 });
});

async function describeAction() {
  const shortcut = await openShortcut();
  chrome.action.setTitle({ title: shortcut ? `Clipr — your clipboard history (${shortcut})` : "Clipr — your clipboard history" });
}

chrome.runtime.onInstalled.addListener(async () => {
  createMenus();
  chrome.alarms.create(WATCH_ALARM, { periodInMinutes: 1 });
  syncPauseState(await readSettings());
  injectIntoOpenTabs();
  describeAction();
});

chrome.runtime.onStartup.addListener(async () => {
  syncPauseState(await readSettings());
  describeAction();
});
