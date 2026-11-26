const FULL_EDGE = 1600;
const THUMB_EDGE = 240;
const MAX_SOURCE_BYTES = 12 * 1024 * 1024;

function fit(width, height, edge) {
  const scale = Math.min(1, edge / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

async function encode(bitmap, edge, quality) {
  const size = fit(bitmap.width, bitmap.height, edge);
  const canvas = new OffscreenCanvas(size.width, size.height);
  const context = canvas.getContext("2d");
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, size.width, size.height);
  return canvas.convertToBlob({ type: "image/webp", quality });
}

export async function blobToDataUrl(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let index = 0; index < bytes.length; index += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  }
  return `data:${blob.type || "application/octet-stream"};base64,${btoa(binary)}`;
}

export async function dataUrlToBlob(dataUrl) {
  return (await fetch(dataUrl)).blob();
}

async function digest(blob) {
  const hash = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  return Array.from(new Uint8Array(hash).slice(0, 12), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function prepareImage(source) {
  const blob = typeof source === "string" ? await dataUrlToBlob(source) : source;
  if (!blob.type.startsWith("image/") || blob.size > MAX_SOURCE_BYTES) return null;
  const bitmap = await createImageBitmap(blob);
  try {
    const [full, thumb, sig] = await Promise.all([encode(bitmap, FULL_EDGE, 0.9), encode(bitmap, THUMB_EDGE, 0.82), digest(blob)]);
    return {
      image: await blobToDataUrl(full),
      thumb: await blobToDataUrl(thumb),
      width: bitmap.width,
      height: bitmap.height,
      bytes: full.size,
      sig: `image:${sig}`,
    };
  } finally {
    bitmap.close();
  }
}
