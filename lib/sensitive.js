const SECRET_PREFIXES = [
  /^sk_(?:live|test)_[0-9a-z]{16,}$/i,
  /^(?:sk|rk|pk)-[0-9a-z_-]{20,}$/i,
  /^gh[pousr]_[0-9a-z]{30,}$/i,
  /^github_pat_[0-9a-z_]{40,}$/i,
  /^xox[abposr]-[0-9a-z-]{10,}$/i,
  /^AKIA[0-9A-Z]{16}$/,
  /^AIza[0-9A-Za-z_-]{35}$/,
  /^glpat-[0-9a-z_-]{20}$/i,
  /^eyJ[0-9a-z_-]{8,}\.[0-9a-z_-]{8,}\.[0-9a-z_-]{8,}$/i,
];

const PRIVATE_KEY = /-----BEGIN [A-Z ]*PRIVATE KEY-----/;

function passesLuhn(digits) {
  let sum = 0;
  for (let index = 0; index < digits.length; index += 1) {
    let digit = Number(digits[digits.length - 1 - index]);
    if (index % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
}

export function looksLikeCardNumber(text) {
  if (!/^[\d\s-]{13,23}$/.test(text)) return false;
  const digits = text.replace(/\D/g, "");
  return digits.length >= 13 && digits.length <= 19 && passesLuhn(digits);
}

function characterClasses(text) {
  return [/[a-z]/, /[A-Z]/, /\d/, /[^\w\s]/].filter((pattern) => pattern.test(text)).length;
}

export function looksLikePassword(text) {
  if (text.length < 8 || text.length > 64 || /\s/.test(text)) return false;
  if (/^(?:https?:|www\.|\/|\.\/|~\/)/i.test(text) || text.includes("@")) return false;
  return characterClasses(text) === 4;
}

export function secretType(raw) {
  const text = raw.trim();
  if (!text) return null;
  if (PRIVATE_KEY.test(text)) return "key";
  if (looksLikeCardNumber(text)) return "card";
  if (SECRET_PREFIXES.some((pattern) => pattern.test(text))) return "key";
  return looksLikePassword(text) ? "password" : null;
}

export function looksSensitive(raw) {
  return secretType(raw) !== null;
}
