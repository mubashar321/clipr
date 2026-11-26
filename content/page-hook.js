(() => {
  const clipboard = globalThis.Clipboard?.prototype;
  if (!clipboard || clipboard.__cliprHooked) return;
  Object.defineProperty(clipboard, "__cliprHooked", { value: true });

  const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
  const originalWriteText = clipboard.writeText;
  const originalWrite = clipboard.write;

  function report(detail) {
    window.postMessage({ source: "clipr-page", ...detail }, window.location.origin === "null" ? "*" : window.location.origin);
  }

  function readAsDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }

  async function reportItems(items) {
    for (const item of items) {
      if (item.types.includes("text/plain")) {
        report({ text: await (await item.getType("text/plain")).text() });
        return;
      }
      const imageType = item.types.find((type) => type.startsWith("image/"));
      if (imageType) {
        const blob = await item.getType(imageType);
        if (blob.size <= MAX_IMAGE_BYTES) report({ image: await readAsDataUrl(blob) });
        return;
      }
    }
  }

  if (typeof originalWriteText === "function") {
    clipboard.writeText = function writeText(text) {
      const result = originalWriteText.call(this, text);
      result.then(() => report({ text: String(text) }), () => undefined);
      return result;
    };
  }

  if (typeof originalWrite === "function") {
    clipboard.write = function write(items) {
      const result = originalWrite.call(this, items);
      result.then(() => reportItems(Array.from(items ?? [])).catch(() => undefined), () => undefined);
      return result;
    };
  }
})();
