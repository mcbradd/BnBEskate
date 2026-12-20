// The lossless masks encode a material ID and two lighting samples per pixel.
// This lets phones without WebGL retain reflections and texture while painting.
export function stills(photo: HTMLElement, id: number) {
  const base = `${import.meta.env.BASE_URL}views/`;
  const canvas = document.createElement("canvas");
  canvas.className = "finish-layer";
  const context = canvas.getContext("2d", { willReadFrequently: true });
  let previous = -1;
  let mask: Promise<ImageData> | undefined;
  let revision = 0;

  async function load(part: number) {
    const image = new Image();
    image.src = `${base}masks/${id}-${part}.png`;
    await image.decode();
    // Decode at native size so material IDs are never interpolated.
    const source = document.createElement("canvas");
    source.width = image.naturalWidth;
    source.height = image.naturalHeight;
    const reader = source.getContext("2d");
    if (!reader) throw new Error("Cannot read material mask");
    reader.drawImage(image, 0, 0);
    return reader.getImageData(0, 0, source.width, source.height);
  }
  return async (part: number, hexes: readonly (string | null)[]) => {
    const version = ++revision;
    if (part !== previous) {
      previous = part;
      mask = undefined;
      canvas.remove();
      photo.style.backgroundImage = `url("${base}${id}-${part}.webp")`;
    }
    if (!hexes.some(Boolean)) {
      canvas.remove();
      return true;
    }
    if (!context) return false;
    try {
      mask ??= load(part);
      const { width, height, data } = await mask;
      if (version !== revision) return true;
      const colors = hexes.map(
        (hex) =>
          hex && [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255),
      );
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const pixels = context.createImageData(width, height);
      for (let i = 0; i < data.length; i += 4) {
        const color = colors[data[i] - 1];
        if (!color) continue;
        const dark = data[i + 2];
        const range = data[i + 1] - dark;
        for (let j = 0; j < 3; j++)
          pixels.data[i + j] = dark + range * color[j];
        pixels.data[i + 3] = 255;
      }
      context.putImageData(pixels, 0, 0);
      photo.append(canvas);
      return true;
    } catch {
      if (version !== revision) return true;
      mask = undefined;
      canvas.remove();
      return false;
    }
  };
}
