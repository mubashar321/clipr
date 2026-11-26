export const SETTINGS_KEY = "settings";

export const DEFAULT_SETTINGS = Object.freeze({
  capture: true,
  pausedUntil: 0,
  readOnOpen: true,
  skipSecrets: true,
  captureIncognito: false,
  ignoredHosts: [],
  historySize: 250,
  closeAfterCopy: true,
  theme: "system",
});

export const HISTORY_SIZES = [100, 250, 500];
export const FOREVER = -1;

export function withDefaults(stored) {
  return { ...DEFAULT_SETTINGS, ...(stored ?? {}) };
}

export async function readSettings() {
  const stored = await chrome.storage.local.get(SETTINGS_KEY);
  return withDefaults(stored[SETTINGS_KEY]);
}

export async function writeSettings(patch) {
  const next = { ...(await readSettings()), ...patch };
  await chrome.storage.local.set({ [SETTINGS_KEY]: next });
  return next;
}

export function isPaused(settings, now = Date.now()) {
  return settings.pausedUntil === FOREVER || settings.pausedUntil > now;
}

export function normalizeHost(input) {
  const value = input.trim().toLowerCase();
  if (!value) return "";
  try {
    return new URL(value.includes("://") ? value : `https://${value}`).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function isIgnoredHost(settings, host) {
  if (!host) return false;
  const bare = host.replace(/^www\./, "");
  return settings.ignoredHosts.some((ignored) => bare === ignored || bare.endsWith(`.${ignored}`));
}

export function applyTheme(theme, root = document.documentElement) {
  const dark = theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  root.dataset.theme = dark ? "dark" : "light";
}
