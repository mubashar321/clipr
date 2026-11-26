import { openShortcut, shortcutKeys } from "../lib/shortcut.js";
import { ITEMS_KEY, readItems } from "../store/history.js";
import { SETTINGS_KEY, applyTheme, isPaused, readSettings, withDefaults, writeSettings } from "../store/settings.js";
import { createActions } from "./actions.js";
import { paintStatic, renderBanner, renderEmpty, renderFilters } from "./chrome-ui.js";
import { saveCurrentClipboard } from "./clipboard-read.js";
import { bindKeyboard } from "./keyboard.js";
import { createList, scrollIntoViewIfNeeded } from "./list.js";
import { createMenu } from "./menu.js";
import { createPreview } from "./preview.js";
import { createToaster } from "./toast.js";
import { buildView, filterCounts } from "./view.js";

const $ = (id) => document.getElementById(id);
const search = $("search");
const scroller = $("scroller");
const state = { items: [], settings: withDefaults(), query: "", filter: "all", selectedId: null, copiedId: null, shortcut: [], view: { sections: [], order: [] } };

const list = createList($("list"));
const toaster = createToaster($("toasts"));
const actions = createActions({ toaster, onCopied });
const preview = createPreview($("sheet"), { onClose: closePreview, actions, onCopyText });
const menu = createMenu({ trigger: $("menu-trigger"), panel: $("menu"), getSettings: () => state.settings, onClear: () => actions.clear() });

function selectedItem() {
  return state.items.find((item) => item.id === state.selectedId) ?? null;
}

function render({ animate = false, scroll = false } = {}) {
  state.view = buildView(state.items, state);
  if (!state.view.order.includes(state.selectedId)) state.selectedId = state.view.order[0] ?? null;
  list.render(state.view, { selectedId: state.selectedId, now: Date.now(), animate });
  if (state.copiedId) list.rowFor(state.copiedId)?.classList.add("is-copied");
  renderFilters($("filters"), filterCounts(state.items), state.filter, pickFilter);
  renderBanner($("banner"), state.settings, isPaused(state.settings), () => writeSettings({ pausedUntil: 0 }));
  renderEmpty($("empty"), { total: state.items.length, visible: state.view.order.length, query: state.query, paused: isPaused(state.settings), shortcut: state.shortcut });
  $("count").textContent = state.items.length ? String(state.items.length) : "";
  search.setAttribute("aria-activedescendant", state.selectedId ? `row-${state.selectedId}` : "");
  if (scroll) scrollIntoViewIfNeeded(list.rowFor(state.selectedId), scroller);
}

function pickFilter(filter) {
  state.filter = filter;
  scroller.scrollTop = 0;
  render();
}

function select(id, scroll = true) {
  if (!id || id === state.selectedId) return;
  state.selectedId = id;
  render({ scroll });
}

function onCopied(item, keepOpen) {
  state.copiedId = item.id;
  list.rowFor(item.id)?.classList.add("is-copied");
  if (state.settings.closeAfterCopy && !keepOpen) {
    setTimeout(() => window.close(), 380);
    return;
  }
  setTimeout(() => {
    state.copiedId = null;
    list.rowFor(item.id)?.classList.remove("is-copied");
  }, 900);
}

async function onCopyText(text) {
  await navigator.clipboard.writeText(text);
  toaster.show(`Copied ${text}`, { tone: "success", duration: 1800 });
}

function openPreview() {
  const item = selectedItem();
  if (item) preview.open(item);
}

function closePreview() {
  preview.close();
  search.focus();
}

const controller = {
  search,
  menuOpen: () => menu.isOpen(),
  previewOpen: () => Boolean(preview.current()),
  move(step) {
    const { order } = state.view;
    if (!order.length) return;
    const index = Math.max(0, order.indexOf(state.selectedId));
    select(order[Math.min(order.length - 1, Math.max(0, index + step))]);
  },
  copySelected: (options) => selectedItem() && actions.copy(selectedItem(), options),
  copyAt(index, options) {
    const item = state.items.find((candidate) => candidate.id === state.view.order[index]);
    if (item) actions.copy(item, options);
  },
  pinSelected: () => selectedItem() && actions.togglePin(selectedItem()),
  deleteSelected() {
    const item = selectedItem();
    if (!item) return;
    const { order } = state.view;
    const index = order.indexOf(item.id);
    state.selectedId = order[index + 1] ?? order[index - 1] ?? null;
    if (preview.current()) preview.close();
    actions.remove([item]);
  },
  openPreview,
  closePreview,
  clearSearch() {
    search.value = "";
    state.query = "";
    render();
  },
};

$("list").addEventListener("click", (event) => {
  const row = event.target.closest(".row");
  if (!row) return;
  const item = state.items.find((candidate) => candidate.id === row.dataset.id);
  if (!item) return;
  const action = event.target.closest("[data-action]")?.dataset.action;
  state.selectedId = item.id;
  if (action === "pin") actions.togglePin(item);
  else if (action === "delete") controller.deleteSelected();
  else if (action === "preview") openPreview();
  else actions.copy(item, { keepOpen: event.shiftKey });
});

$("list").addEventListener("mousemove", (event) => {
  const row = event.target.closest(".row");
  if (row && row.dataset.id !== state.selectedId) select(row.dataset.id, false);
});

search.addEventListener("input", () => {
  state.query = search.value;
  state.selectedId = null;
  scroller.scrollTop = 0;
  render();
});

$("open-settings").addEventListener("click", () => chrome.runtime.openOptionsPage());

chrome.storage.onChanged.addListener(async (changes, area) => {
  if (area !== "local") return;
  if (changes[SETTINGS_KEY]) {
    state.settings = withDefaults(changes[SETTINGS_KEY].newValue);
    applyTheme(state.settings.theme);
  }
  if (changes[ITEMS_KEY]) state.items = changes[ITEMS_KEY].newValue ?? [];
  render({ animate: Boolean(changes[ITEMS_KEY]) });
  const open = preview.current();
  if (open && changes[ITEMS_KEY]) {
    const fresh = state.items.find((item) => item.id === open.id);
    if (fresh) preview.open(fresh);
  }
});

async function start() {
  paintStatic();
  bindKeyboard(controller);
  const [settings, items, shortcut] = await Promise.all([readSettings(), readItems(), openShortcut()]);
  Object.assign(state, { settings, items, shortcut: shortcutKeys(shortcut) });
  applyTheme(settings.theme);
  render();
  document.body.classList.add("is-ready");
  search.focus();
  saveCurrentClipboard(settings);
}

start();
