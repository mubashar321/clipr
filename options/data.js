import { IMAGE_PREFIX, ITEMS_KEY, readItems } from "../store/history.js";
import { formatBytes, send } from "../ui/dom.js";

export async function storageSummary() {
  const [items, bytes] = await Promise.all([readItems(), chrome.storage.local.getBytesInUse(null)]);
  const pinned = items.filter((item) => item.pinned).length;
  return { total: items.length, pinned, size: formatBytes(bytes) || "0 KB" };
}

export async function exportHistory() {
  const items = await readItems();
  const imageKeys = items.filter((item) => item.kind === "image").map((item) => `${IMAGE_PREFIX}${item.id}`);
  const images = imageKeys.length ? await chrome.storage.local.get(imageKeys) : {};
  const exported = items.map(({ thumb, sig, ...item }) => ({
    ...item,
    createdAt: new Date(item.createdAt).toISOString(),
    image: images[`${IMAGE_PREFIX}${item.id}`] ?? undefined,
  }));
  const blob = new Blob([JSON.stringify({ app: "Clipr", version: 1, exportedAt: new Date().toISOString(), items: exported }, null, 2)], {
    type: "application/json",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `clipr-history-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export async function clearEverything() {
  return send("clipr:clear", { keepPinned: false });
}

export function watchItems(onChange) {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes[ITEMS_KEY]) onChange();
  });
}
