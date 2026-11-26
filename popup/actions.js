import { readImage } from "../store/history.js";
import { send } from "../ui/dom.js";

async function toPng(dataUrl) {
  const bitmap = await createImageBitmap(await (await fetch(dataUrl)).blob());
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  canvas.getContext("2d").drawImage(bitmap, 0, 0);
  bitmap.close();
  return canvas.convertToBlob({ type: "image/png" });
}

export async function writeToClipboard(item) {
  if (item.kind === "image") {
    const image = await readImage(item.id);
    if (!image) throw new Error("This image is no longer stored.");
    await navigator.clipboard.write([new ClipboardItem({ "image/png": toPng(image) })]);
    return;
  }
  await navigator.clipboard.writeText(item.text);
}

export function createActions({ toaster, onCopied }) {
  async function copy(item, { keepOpen = false } = {}) {
    try {
      await writeToClipboard(item);
      await send("clipr:used", { id: item.id });
      onCopied(item, keepOpen);
    } catch (error) {
      toaster.show(error.message || "Couldn't copy that.", { tone: "error" });
    }
  }

  async function togglePin(item) {
    await send("clipr:update", { id: item.id, patch: { pinned: !item.pinned } });
    toaster.show(item.pinned ? "Unpinned" : "Pinned — it stays until you remove it");
  }

  async function remove(items) {
    const removed = await send("clipr:remove", { ids: items.map((item) => item.id) });
    if (!removed?.length) return;
    toaster.show(removed.length === 1 ? "Deleted" : `Deleted ${removed.length} items`, {
      action: { label: "Undo", icon: "undo", run: () => send("clipr:restore", { removed }) },
      duration: 6000,
    });
  }

  async function clear() {
    const count = await send("clipr:clear", { keepPinned: true });
    toaster.show(count ? `Cleared ${count} item${count === 1 ? "" : "s"} · pinned kept` : "Nothing to clear");
  }

  return { copy, togglePin, remove, clear };
}
