import { searchItems } from "../lib/search.js";
import { groupLabel } from "../lib/time.js";

export const FILTERS = [
  { id: "all", label: "All", test: () => true },
  { id: "pinned", label: "Pinned", test: (item) => item.pinned },
  { id: "text", label: "Text", test: (item) => item.kind === "text" || item.kind === "email" },
  { id: "link", label: "Links", test: (item) => item.kind === "link" },
  { id: "image", label: "Images", test: (item) => item.kind === "image" },
  { id: "code", label: "Code", test: (item) => item.kind === "code" },
  { id: "color", label: "Colours", test: (item) => item.kind === "color" },
  { id: "secret", label: "Passwords", test: (item) => item.kind === "secret" },
];

export function filterCounts(items) {
  return Object.fromEntries(FILTERS.map((filter) => [filter.id, items.filter(filter.test).length]));
}

function groupByDay(entries, now) {
  const sections = [];
  for (const entry of entries) {
    const label = groupLabel(entry.item.createdAt, now);
    const last = sections[sections.length - 1];
    if (last?.label === label) last.entries.push(entry);
    else sections.push({ label, entries: [entry] });
  }
  return sections;
}

export function buildView(items, { query, filter }, now = Date.now()) {
  const active = FILTERS.find((candidate) => candidate.id === filter) ?? FILTERS[0];
  const matches = searchItems(items.filter(active.test), query);
  let sections;
  if (query.trim()) {
    sections = matches.length ? [{ label: matches.length === 1 ? "1 match" : `${matches.length} matches`, entries: matches }] : [];
  } else if (active.id === "all") {
    const pinned = matches.filter((entry) => entry.item.pinned);
    const rest = matches.filter((entry) => !entry.item.pinned);
    sections = [...(pinned.length ? [{ label: "Pinned", entries: pinned }] : []), ...groupByDay(rest, now)];
  } else {
    sections = active.id === "pinned" ? (matches.length ? [{ label: "Pinned", entries: matches }] : []) : groupByDay(matches, now);
  }
  const order = sections.flatMap((section) => section.entries.map((entry) => entry.item.id));
  return { sections, order };
}
