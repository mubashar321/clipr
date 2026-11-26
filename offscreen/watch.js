import { blobToDataUrl } from "../lib/image.js";

const TEXT_POLL_MS = 1000;
const IMAGE_POLL_MS = 2500;
const STUCK_MS = 3000;
const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
const sink = document.getElementById("sink");

let baseline = null;
let holdsImage = false;
let settle = null;

async function imageSignature(file) {
  const head = await file.slice(0, 65536).arrayBuffer();
  const hash = await crypto.subtle.digest("SHA-1", head);
  return `image:${file.size}:${Array.from(new Uint8Array(hash).slice(0, 8), (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

async function snapshot(data) {
  const text = data?.getData("text/plain") ?? "";
  if (text.trim()) return { sig: `text:${text}`, text };
  const file = [...(data?.files ?? [])].find((candidate) => candidate.type.startsWith("image/"));
  if (file) return { sig: await imageSignature(file), file };
  return { sig: "empty" };
}

async function report(current) {
  if (current.text) {
    await chrome.runtime.sendMessage({ type: "clipr:watched", payload: { text: current.text } });
    return;
  }
  if (current.file && current.file.size <= MAX_IMAGE_BYTES) {
    await chrome.runtime.sendMessage({ type: "clipr:watched", payload: { image: await blobToDataUrl(current.file) } });
  }
}

async function handlePaste(event) {
  event.preventDefault();
  const current = await snapshot(event.clipboardData);
  holdsImage = Boolean(current.file);
  const first = baseline === null;
  if (current.sig === baseline) return;
  baseline = current.sig;
  if (!first && current.sig !== "empty") await report(current);
}

function readOnce() {
  return new Promise((resolve) => {
    settle = resolve;
    const timer = setTimeout(resolve, STUCK_MS);
    sink.value = "";
    sink.focus();
    if (!document.execCommand("paste")) {
      clearTimeout(timer);
      resolve();
    }
  });
}

document.addEventListener("paste", (event) => {
  handlePaste(event)
    .catch(() => {
      baseline = null;
    })
    .finally(() => settle?.());
});

async function loop() {
  await readOnce();
  setTimeout(loop, holdsImage ? IMAGE_POLL_MS : TEXT_POLL_MS);
}

loop();
