import { h, prefersReducedMotion } from "../ui/dom.js";
import { createRowElement, fillRow, rowSignature } from "./row.js";

export function createList(container) {
  const rows = new Map();
  const signatures = new WeakMap();
  const headers = new Map();
  let firstPaint = true;

  function header(label) {
    if (!headers.has(label)) headers.set(label, h("div", { className: "section-label", role: "presentation" }, label));
    return headers.get(label);
  }

  function measure() {
    const positions = new Map();
    for (const [id, element] of rows) if (element.isConnected) positions.set(id, element.getBoundingClientRect().top);
    return positions;
  }

  function animateMoves(before) {
    for (const [id, element] of rows) {
      const previous = before.get(id);
      if (previous == null) continue;
      const delta = previous - element.getBoundingClientRect().top;
      if (Math.abs(delta) < 1) continue;
      element.animate([{ transform: `translateY(${delta}px)` }, { transform: "translateY(0)" }], {
        duration: 260,
        easing: "cubic-bezier(.2,.8,.2,1)",
      });
    }
  }

  function render(view, { selectedId, now, animate }) {
    const motion = animate && !firstPaint && !prefersReducedMotion();
    const before = motion ? measure() : null;
    const minute = Math.floor(now / 60_000);
    const nodes = [];
    const seen = new Set();
    let index = 0;
    for (const section of view.sections) {
      nodes.push(header(section.label));
      for (const entry of section.entries) {
        const id = entry.item.id;
        seen.add(id);
        let element = rows.get(id);
        const isNew = !element;
        if (isNew) {
          element = createRowElement(id);
          rows.set(id, element);
        }
        const selected = id === selectedId;
        const signature = rowSignature(entry, index, selected, minute);
        if (signatures.get(element) !== signature) {
          fillRow(element, entry, { index, selected, now });
          signatures.set(element, signature);
        }
        if (isNew && motion) element.classList.add("is-entering");
        nodes.push(element);
        index += 1;
      }
    }
    for (const id of [...rows.keys()]) if (!seen.has(id)) rows.delete(id);
    container.replaceChildren(...nodes);
    if (before) animateMoves(before);
    firstPaint = false;
  }

  function rowFor(id) {
    return rows.get(id) ?? null;
  }

  return { render, rowFor };
}

export function scrollIntoViewIfNeeded(element, scroller) {
  if (!element) return;
  const box = element.getBoundingClientRect();
  const frame = scroller.getBoundingClientRect();
  const stickyOffset = 30;
  if (box.top < frame.top + stickyOffset) scroller.scrollTop -= frame.top + stickyOffset - box.top;
  else if (box.bottom > frame.bottom) scroller.scrollTop += box.bottom - frame.bottom + 4;
}
