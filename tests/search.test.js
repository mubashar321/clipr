import assert from "node:assert/strict";
import { test } from "node:test";
import { matchItem, queryTokens, searchItems } from "../lib/search.js";

const items = [
  { id: "a", kind: "text", text: "Quarterly report draft" },
  { id: "b", kind: "link", text: "https://github.com/tribeawl/report", source: { host: "github.com" } },
  { id: "c", kind: "code", text: "const reporter = createReporter();" },
  { id: "d", kind: "text", text: "Café menu", pinned: true },
];

test("every token must match somewhere", () => {
  assert.equal(matchItem(items[0], queryTokens("report draft")).ranges.length, 2);
  assert.equal(matchItem(items[0], queryTokens("report missing")), null);
});

test("source host counts as a match without highlighting", () => {
  const match = matchItem(items[1], queryTokens("github"));
  assert.ok(match);
  assert.deepEqual(match.ranges, [[8, 14]]);
  assert.ok(matchItem({ id: "x", kind: "text", text: "hello", source: { host: "notion.so" } }, queryTokens("notion")));
});

test("word starts rank above mid-word hits and accents fold", () => {
  const pair = [
    { id: "mid", kind: "text", text: "misreported" },
    { id: "start", kind: "text", text: "the report" },
  ];
  assert.equal(searchItems(pair, "report")[0].item.id, "start");
  assert.equal(searchItems(items, "cafe")[0].item.id, "d");
});

test("an empty query returns everything in order", () => {
  assert.deepEqual(searchItems(items, "  ").map((entry) => entry.item.id), ["a", "b", "c", "d"]);
});
