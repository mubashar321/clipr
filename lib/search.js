function fold(text) {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function queryTokens(query) {
  return fold(query).split(/\s+/).filter(Boolean);
}

function isWordStart(text, index) {
  return index === 0 || /[\s\-_./:([{"'`]/.test(text[index - 1]);
}

function locate(haystack, token) {
  let best = -1;
  let from = 0;
  while (from <= haystack.length) {
    const index = haystack.indexOf(token, from);
    if (index === -1) break;
    if (isWordStart(haystack, index)) return { index, wordStart: true };
    if (best === -1) best = index;
    from = index + 1;
  }
  return best === -1 ? null : { index: best, wordStart: false };
}

function mergeRanges(ranges) {
  const sorted = [...ranges].sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const range of sorted) {
    const last = merged[merged.length - 1];
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
    else merged.push([...range]);
  }
  return merged;
}

export function matchItem(item, tokens) {
  if (tokens.length === 0) return { score: 0, ranges: [] };
  const hidden = item.kind === "secret";
  const body = hidden ? "" : fold(item.text ?? "");
  const extra = fold([item.source?.host, item.source?.title, hidden ? "password secret" : item.kind].filter(Boolean).join(" "));
  let score = 0;
  const ranges = [];
  for (const token of tokens) {
    const inBody = locate(body, token);
    if (inBody) {
      ranges.push([inBody.index, inBody.index + token.length]);
      score += (inBody.wordStart ? 12 : 6) + Math.max(0, 6 - inBody.index / 40);
      continue;
    }
    const inExtra = locate(extra, token);
    if (!inExtra) return null;
    score += inExtra.wordStart ? 4 : 2;
  }
  if (item.pinned) score += 3;
  return { score, ranges: mergeRanges(ranges) };
}

export function searchItems(items, query) {
  const tokens = queryTokens(query);
  if (tokens.length === 0) return items.map((item) => ({ item, ranges: [] }));
  return items
    .map((item, order) => ({ item, order, match: matchItem(item, tokens) }))
    .filter((entry) => entry.match)
    .sort((a, b) => b.match.score - a.match.score || a.order - b.order)
    .map(({ item, match }) => ({ item, ranges: match.ranges }));
}
