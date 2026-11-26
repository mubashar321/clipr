const URL_PATTERN = /^(?:https?:\/\/|www\.)[^\s<>"]+$/i;
const EMAIL_PATTERN = /^[^\s@<>()]+@[^\s@<>()]+\.[a-z]{2,}$/i;
const HEX_PATTERN = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const FUNCTION_COLOR_PATTERN = /^(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(\s*[\d.%\s,/+-]+\)$/i;
const SHELL_PATTERN = /^(?:\$ |> )?(?:npm|npx|pnpm|yarn|bun|git|cd|ls|sudo|curl|wget|docker|kubectl|pip|pip3|python3?|node|brew|apt|apt-get|ssh|scp|chmod|chown|mkdir|rm|mv|cp|cat|echo|export|make|cargo|go|gh|rails|bundle)\s+\S/;
const CODE_KEYWORDS = /\b(?:const|let|var|function|return|import|export|class|interface|def|async|await|public|private|static|void|SELECT|INSERT|UPDATE|DELETE|FROM|WHERE|elif|lambda|fn|impl|struct|enum|package)\b/;
const CODE_SYMBOLS = /[{};]\s*$|=>|\)\s*{|<\/?[a-z][\w-]*[\s>]|^\s*[#@]\w+/m;

export function normalizeUrl(text) {
  const candidate = /^www\./i.test(text) ? `https://${text}` : text;
  try {
    const url = new URL(candidate);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

export function isColor(text) {
  return HEX_PATTERN.test(text) || FUNCTION_COLOR_PATTERN.test(text);
}

export function looksLikeCode(text) {
  const lines = text.split(/\r?\n/);
  if (lines.length === 1) return SHELL_PATTERN.test(text.trim());
  const indented = lines.filter((line) => /^(?: {2,}|\t)\S/.test(line)).length;
  const symbolic = lines.filter((line) => CODE_SYMBOLS.test(line)).length;
  const keywords = CODE_KEYWORDS.test(text) ? 1 : 0;
  const score = (indented > 0 ? 1 : 0) + (symbolic >= Math.max(1, lines.length / 4) ? 1 : 0) + keywords;
  return score >= 2;
}

export function classifyText(raw) {
  const text = raw.replace(/\r\n/g, "\n");
  const trimmed = text.trim();
  if (!trimmed.includes("\n") && !trimmed.includes(" ")) {
    if (URL_PATTERN.test(trimmed)) {
      const url = normalizeUrl(trimmed);
      if (url) return { kind: "link", text: trimmed, url };
    }
    if (EMAIL_PATTERN.test(trimmed)) return { kind: "email", text: trimmed };
  }
  if (isColor(trimmed)) return { kind: "color", text: trimmed };
  if (looksLikeCode(text)) return { kind: "code", text };
  return { kind: "text", text };
}

export function textSignature(kind, text) {
  const normalized = text
    .replace(/\r\n?/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+$/gm, "")
    .trim();
  return `${kind === "image" ? "image" : "text"}:${normalized}`;
}
