const SUPPRESS_MS = 3000;
const PAGE_COPY_MS = 6000;
let suppressedUntil = 0;
let lastPageCopy = { loose: "", at: 0 };

function loose(text) {
  return String(text ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function suppressWatch() {
  suppressedUntil = Date.now() + SUPPRESS_MS;
}

export function rememberPageCopy(text) {
  lastPageCopy = { loose: loose(text), at: Date.now() };
}

export function watchSuppressed(payload) {
  if (Date.now() < suppressedUntil) return true;
  const recent = Date.now() - lastPageCopy.at < PAGE_COPY_MS;
  return recent && typeof payload?.text === "string" && loose(payload.text) === lastPageCopy.loose;
}

export async function focusedTab() {
  try {
    const window = await chrome.windows.getLastFocused({ populate: true });
    if (!window?.focused) return null;
    return window.tabs?.find((tab) => tab.active) ?? null;
  } catch {
    return null;
  }
}
