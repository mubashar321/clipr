const DOTS = "••••••";

export const SECRET_LABEL = { password: "Password", card: "Card number", key: "API key" };

export function maskSecret(text, type) {
  const value = text.trim();
  if (type === "card") return `•••• ${value.replace(/\D/g, "").slice(-4)}`;
  if (/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(value)) return `Private key ${DOTS}`;
  const shown = Math.min(4, Math.floor(value.length / 3));
  return `${value.slice(0, shown)}${DOTS}`;
}
