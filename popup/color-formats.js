function toHex(channel) {
  return Math.round(channel).toString(16).padStart(2, "0").toUpperCase();
}

function rgbToHsl(r, g, b) {
  const [red, green, blue] = [r / 255, g / 255, b / 255];
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  if (max === min) return [0, 0, Math.round(lightness * 100)];
  const delta = max - min;
  const saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
  let hue;
  if (max === red) hue = (green - blue) / delta + (green < blue ? 6 : 0);
  else if (max === green) hue = (blue - red) / delta + 2;
  else hue = (red - green) / delta + 4;
  return [Math.round(hue * 60), Math.round(saturation * 100), Math.round(lightness * 100)];
}

export function colorFormats(value) {
  const probe = document.createElement("span");
  probe.style.color = value;
  if (!probe.style.color) return [];
  document.body.append(probe);
  const resolved = getComputedStyle(probe).color;
  probe.remove();
  const channels = resolved.match(/[\d.]+/g)?.map(Number) ?? [];
  if (channels.length < 3 || !resolved.startsWith("rgb")) return [{ label: "Value", value }];
  const [r, g, b, alpha = 1] = channels;
  const [hue, saturation, lightness] = rgbToHsl(r, g, b);
  const alphaHex = alpha < 1 ? toHex(alpha * 255) : "";
  const alphaPart = alpha < 1 ? ` / ${Math.round(alpha * 100)}%` : "";
  return [
    { label: "HEX", value: `#${toHex(r)}${toHex(g)}${toHex(b)}${alphaHex}` },
    { label: "RGB", value: `rgb(${Math.round(r)} ${Math.round(g)} ${Math.round(b)}${alphaPart})` },
    { label: "HSL", value: `hsl(${hue} ${saturation}% ${lightness}%${alphaPart})` },
  ];
}
