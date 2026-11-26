import { blobToDataUrl } from "../lib/image.js";
import { isPaused } from "../store/settings.js";
import { send } from "../ui/dom.js";

async function firstPayload() {
  const [entry] = await navigator.clipboard.read();
  if (!entry) return null;
  if (entry.types.includes("text/plain")) return { text: await (await entry.getType("text/plain")).text() };
  const imageType = entry.types.find((type) => type.startsWith("image/"));
  if (imageType) return { image: await blobToDataUrl(await entry.getType(imageType)) };
  return null;
}

export async function saveCurrentClipboard(settings) {
  if (!settings.readOnOpen || isPaused(settings)) return;
  try {
    const payload = await firstPayload();
    if (payload) await send("clipr:capture", { payload: { ...payload, origin: "clipboard" } });
  } catch {
    return;
  }
}
