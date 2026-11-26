const BADGES = {
  ok: { text: "✓", color: "#A86566" },
  error: { text: "!", color: "#C2410C" },
  paused: { text: "II", color: "#6B6B73" },
};

let clearTimer = 0;
let restingBadge = "";

export function setRestingBadge(kind) {
  restingBadge = kind;
  if (!clearTimer) paint(kind);
}

function paint(kind) {
  const badge = BADGES[kind];
  chrome.action.setBadgeText({ text: badge?.text ?? "" });
  if (badge) {
    chrome.action.setBadgeBackgroundColor({ color: badge.color });
    chrome.action.setBadgeTextColor({ color: "#FFFFFF" });
  }
}

export function flashBadge(kind) {
  clearTimeout(clearTimer);
  paint(kind);
  clearTimer = setTimeout(() => {
    clearTimer = 0;
    paint(restingBadge);
  }, 1400);
}
