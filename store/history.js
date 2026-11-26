export const ITEMS_KEY = "items";
export const IMAGE_PREFIX = "image:";
const MAX_IMAGES = 60;

let queue = Promise.resolve();

function serial(task) {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

export async function readItems() {
  const stored = await chrome.storage.local.get(ITEMS_KEY);
  return Array.isArray(stored[ITEMS_KEY]) ? stored[ITEMS_KEY] : [];
}

export async function readImage(id) {
  const key = `${IMAGE_PREFIX}${id}`;
  const stored = await chrome.storage.local.get(key);
  return stored[key] ?? null;
}

function prune(items, historySize) {
  const kept = [];
  const dropped = [];
  let unpinned = 0;
  let images = 0;
  for (const item of items) {
    const overLimit = !item.pinned && (unpinned >= historySize || (item.kind === "image" && images >= MAX_IMAGES));
    if (overLimit) {
      dropped.push(item);
      continue;
    }
    if (!item.pinned) unpinned += 1;
    if (item.kind === "image" && !item.pinned) images += 1;
    kept.push(item);
  }
  return { kept, dropped };
}

async function save(items, historySize, extra = {}) {
  const { kept, dropped } = prune(items, historySize);
  await chrome.storage.local.set({ [ITEMS_KEY]: kept, ...extra });
  const orphaned = dropped.filter((item) => item.kind === "image").map((item) => `${IMAGE_PREFIX}${item.id}`);
  if (orphaned.length) await chrome.storage.local.remove(orphaned);
  return kept;
}

function newId() {
  return `${Date.now().toString(36)}${crypto.getRandomValues(new Uint32Array(1))[0].toString(36)}`;
}

export function addItem(entry, { historySize, bumpExisting }) {
  return serial(async () => {
    const items = await readItems();
    const existing = items.find((item) => item.sig === entry.sig);
    if (existing) {
      if (!bumpExisting) return { item: existing, added: false };
      const bumped = { ...existing, createdAt: Date.now(), source: entry.source ?? existing.source };
      await save([bumped, ...items.filter((item) => item.id !== existing.id)], historySize);
      return { item: bumped, added: false };
    }
    const { image, ...fields } = entry;
    const item = { ...fields, id: newId(), createdAt: Date.now(), usedAt: 0, uses: 0, pinned: false };
    const extra = image ? { [`${IMAGE_PREFIX}${item.id}`]: image } : {};
    await save([item, ...items], historySize, extra);
    return { item, added: true };
  });
}

export function updateItem(id, patch, historySize) {
  return serial(async () => {
    const items = await readItems();
    await save(items.map((item) => (item.id === id ? { ...item, ...patch } : item)), historySize);
  });
}

export function markUsed(id, historySize) {
  return serial(async () => {
    const items = await readItems();
    const used = items.find((item) => item.id === id);
    if (!used) return;
    const moved = { ...used, usedAt: Date.now(), uses: (used.uses ?? 0) + 1, createdAt: Date.now() };
    await save([moved, ...items.filter((item) => item.id !== id)], historySize);
  });
}

export function removeItems(ids) {
  return serial(async () => {
    const items = await readItems();
    const removing = new Set(ids);
    const removed = [];
    for (const [index, item] of items.entries()) {
      if (!removing.has(item.id)) continue;
      removed.push({ index, item, image: item.kind === "image" ? await readImage(item.id) : null });
    }
    await chrome.storage.local.set({ [ITEMS_KEY]: items.filter((item) => !removing.has(item.id)) });
    await chrome.storage.local.remove(removed.filter((entry) => entry.image).map((entry) => `${IMAGE_PREFIX}${entry.item.id}`));
    return removed;
  });
}

export function restoreItems(removed, historySize) {
  return serial(async () => {
    const items = await readItems();
    const present = new Set(items.map((item) => item.id));
    const extra = {};
    for (const entry of [...removed].sort((a, b) => a.index - b.index)) {
      if (present.has(entry.item.id)) continue;
      items.splice(Math.min(entry.index, items.length), 0, entry.item);
      if (entry.image) extra[`${IMAGE_PREFIX}${entry.item.id}`] = entry.image;
    }
    await save(items, historySize, extra);
  });
}

export function clearHistory({ keepPinned }) {
  return serial(async () => {
    const items = await readItems();
    const removed = keepPinned ? items.filter((item) => !item.pinned) : items;
    const kept = keepPinned ? items.filter((item) => item.pinned) : [];
    await chrome.storage.local.set({ [ITEMS_KEY]: kept });
    const images = removed.filter((item) => item.kind === "image").map((item) => `${IMAGE_PREFIX}${item.id}`);
    if (images.length) await chrome.storage.local.remove(images);
    return removed.length;
  });
}

export function reprune(historySize) {
  return serial(async () => save(await readItems(), historySize));
}
