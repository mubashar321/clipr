import { isPaused } from "../store/settings.js";

const WATCH_PATH = "offscreen/watch.html";
let pending = null;

async function hasWatcher() {
  const contexts = await chrome.runtime.getContexts({
    contextTypes: ["OFFSCREEN_DOCUMENT"],
    documentUrls: [chrome.runtime.getURL(WATCH_PATH)],
  });
  return contexts.length > 0;
}

async function startWatcher() {
  if (await hasWatcher()) return;
  pending ??= chrome.offscreen
    .createDocument({
      url: WATCH_PATH,
      reasons: ["CLIPBOARD"],
      justification: "Saves what you copy in other apps, like screenshots, to your Clipr history.",
    })
    .catch(() => undefined)
    .finally(() => {
      pending = null;
    });
  await pending;
}

async function stopWatcher() {
  if (await hasWatcher()) await chrome.offscreen.closeDocument().catch(() => undefined);
}

export async function syncWatcher(settings) {
  if (settings.capture && !isPaused(settings)) await startWatcher();
  else await stopWatcher();
}
