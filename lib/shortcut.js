const MAC_SYMBOLS = new Set(["⌘", "⌥", "⇧", "⌃"]);

export function shortcutKeys(shortcut) {
  const value = (shortcut ?? "").trim();
  if (!value) return [];
  if (value.includes("+")) return value.split("+").map((key) => key.trim()).filter(Boolean);
  const keys = [];
  let rest = "";
  for (const character of value) {
    if (MAC_SYMBOLS.has(character)) keys.push(character);
    else rest += character;
  }
  return rest ? [...keys, rest] : keys;
}

export async function openShortcut() {
  const commands = await chrome.commands.getAll();
  return commands.find((command) => command.name === "_execute_action")?.shortcut ?? "";
}
