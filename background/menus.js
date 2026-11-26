import { capture, sourceFrom } from "./capture.js";
import { flashBadge } from "./badge.js";

const MENUS = [
  { id: "save-selection", title: "Save selection to Clipr", contexts: ["selection"] },
  { id: "save-link", title: "Save link to Clipr", contexts: ["link"] },
  { id: "save-image", title: "Save image to Clipr", contexts: ["image"] },
];

export function createMenus() {
  chrome.contextMenus.removeAll(() => {
    for (const menu of MENUS) chrome.contextMenus.create(menu);
  });
}

async function frameSelection(tab, frameId, fallback) {
  try {
    const reply = await chrome.tabs.sendMessage(tab.id, { type: "clipr:selection" }, { frameId: frameId ?? 0 });
    return typeof reply?.text === "string" && reply.text.trim() ? reply.text : fallback;
  } catch {
    return fallback;
  }
}

async function fetchImage(srcUrl) {
  const response = await fetch(srcUrl, { credentials: "include" });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.blob();
}

async function payloadFor(info, tab) {
  if (info.menuItemId === "save-selection") return { text: await frameSelection(tab, info.frameId, info.selectionText ?? "") };
  if (info.menuItemId === "save-link") return { text: info.linkUrl };
  if (info.menuItemId === "save-image") return { image: await fetchImage(info.srcUrl) };
  return null;
}

export async function handleMenuClick(info, tab) {
  try {
    const payload = await payloadFor(info, tab);
    if (!payload) return;
    const sender = { tab, url: info.frameUrl ?? info.pageUrl };
    const result = await capture({ ...payload, origin: "menu", source: sourceFrom(sender) }, sender);
    flashBadge(result.saved ? "ok" : "error");
  } catch {
    flashBadge("error");
  }
}
