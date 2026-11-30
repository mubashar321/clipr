import { classifyText, textSignature } from "../lib/classify.js";
import { prepareImage } from "../lib/image.js";
import { secretType } from "../lib/sensitive.js";
import { addItem } from "../store/history.js";
import { isIgnoredHost, isPaused, readSettings } from "../store/settings.js";
import { watchSuppressed } from "./focused-tab.js";

const MAX_TEXT = 200_000;
const DISMISSED_KEY = "dismissedSig";

export async function rememberDismissed(sigs) {
  if (sigs.length) await chrome.storage.session.set({ [DISMISSED_KEY]: sigs[0] });
}

async function wasDismissed(sig) {
  const stored = await chrome.storage.session.get(DISMISSED_KEY);
  return stored[DISMISSED_KEY] === sig;
}

function hostOf(url) {
  try {
    const parsed = new URL(url);
    return /^https?:$/.test(parsed.protocol) ? parsed.hostname.replace(/^www\./, "") : "";
  } catch {
    return "";
  }
}

export function sourceFrom(sender) {
  const url = sender?.tab?.url ?? sender?.url ?? "";
  const host = hostOf(url);
  return host ? { url, host, title: sender?.tab?.title ?? "" } : null;
}

function allowed(settings, origin, sender) {
  if (origin === "menu") return true;
  if (isPaused(settings)) return false;
  if (origin === "clipboard") return settings.readOnOpen;
  if (!settings.capture) return false;
  if (sender?.tab?.incognito && !settings.captureIncognito) return false;
  return !isIgnoredHost(settings, hostOf(sender?.tab?.url ?? "")) && !isIgnoredHost(settings, hostOf(sender?.url ?? ""));
}

async function buildEntry(payload) {
  if (payload.image) {
    const prepared = await prepareImage(payload.image);
    if (!prepared) return null;
    const { sig, ...rest } = prepared;
    return { kind: "image", text: payload.alt ?? "", sig, ...rest };
  }
  const raw = typeof payload.text === "string" ? payload.text : "";
  if (!raw.trim() || raw.length > MAX_TEXT) return null;
  const secret = secretType(raw) ?? (payload.secretField ? "password" : null);
  if (secret) return { kind: "secret", secret, text: raw.trim(), sig: textSignature("secret", raw) };
  const classified = classifyText(raw);
  return { ...classified, sig: textSignature(classified.kind, classified.text) };
}

const PASSIVE = new Set(["clipboard", "watch"]);

export async function capture(payload, sender) {
  const origin = payload.origin ?? "copy";
  const settings = await readSettings();
  if (origin === "watch" && watchSuppressed(payload)) return { saved: false, reason: "suppressed" };
  if (!allowed(settings, origin, sender)) return { saved: false, reason: "off" };
  const sensitive = typeof payload.text === "string" && (payload.secretField || secretType(payload.text) !== null);
  if (origin !== "menu" && settings.skipSecrets && sensitive) {
    return { saved: false, reason: "sensitive" };
  }
  const entry = await buildEntry(payload);
  if (!entry) return { saved: false, reason: "empty" };
  if (PASSIVE.has(origin) && (await wasDismissed(entry.sig))) return { saved: false, reason: "dismissed" };
  const source = payload.source ?? sourceFrom(sender);
  const result = await addItem(
    { ...entry, origin, source },
    { historySize: settings.historySize, bumpExisting: !PASSIVE.has(origin) },
  );
  return { saved: true, added: result.added, id: result.item.id };
}
