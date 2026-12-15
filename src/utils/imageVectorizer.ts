export type VectorizeStyle = 'color' | 'gold' | 'berry' | 'dark';

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function rgbToHex({ r, g, b }: Rgb): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${clamp(r).toString(16).padStart(2, '0')}${clamp(g)
    .toString(16)
    .padStart(2, '0')}${clamp(b).toString(16).padStart(2, '0')}`.toUpperCase();
}

function colorDistSq(a: Rgb, b: Rgb): number {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return dr * dr + dg * dg + db * db;
}

function luminance({ r, g, b }: Rgb): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function loadBitmap(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

/**
 * Quantizes foreground pixels into K representative colors via deterministic k-means.
 */
function quantizePalette(pixels: Rgb[], k: number): Rgb[] {
  if (pixels.length === 0) return [{ r: 140, g: 45, b: 82 }];
  const sorted = [...pixels].sort((a, b) => luminance(a) - luminance(b));
  const centroids: Rgb[] = [];
  for (let i = 0; i < k; i++) {
    const idx = Math.min(
      sorted.length - 1,
      Math.floor(((i + 0.5) / k) * sorted.length)
    );
    centroids.push({ ...sorted[idx] });
  }

  for (let iter = 0; iter < 6; iter++) {
    const sums = Array.from({ length: k }, () => ({ r: 0, g: 0, b: 0, count: 0 }));
    for (const p of pixels) {
      let best = 0;
      let bestDist = Infinity;
      for (let c = 0; c < k; c++) {
        const d = colorDistSq(p, centroids[c]);
        if (d < bestDist) {
          bestDist = d;
          best = c;
        }
      }
      sums[best].r += p.r;
      sums[best].g += p.g;
      sums[best].b += p.b;
      sums[best].count += 1;
    }
    for (let c = 0; c < k; c++) {
      if (sums[c].count > 0) {
        centroids[c] = {
          r: sums[c].r / sums[c].count,
          g: sums[c].g / sums[c].count,
          b: sums[c].b / sums[c].count,
        };
      }
    }
  }

  return centroids;
}

/**
 * Converts a raster logo or image into a clean, lightweight SVG vector (viewBox 0 0 120 120)
 * by removing uniform backdrop, posterizing into layered vector bands, and merging contiguous spans
 * into crisp SVG <path> elements suitable for slides, SVG downloads, and Canvas 2D export.
 */
export async function vectorizeImageToSvg(
  imageSrc: string,
  style: VectorizeStyle = 'color',
  removeBackdrop = true
): Promise<string> {
  const img = await loadBitmap(imageSrc);
  const grid = 64;
  const canvas = document.createElement('canvas');
  canvas.width = grid;
  canvas.height = grid;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  // Center-fit image into square canvas
  const side = Math.min(img.width, img.height);
  const sx = Math.max(0, (img.width - side) / 2);
  const sy = Math.max(0, (img.height - side) / 2);
  ctx.clearRect(0, 0, grid, grid);
  ctx.drawImage(img, sx, sy, side, side, 0, 0, grid, grid);

  const { data } = ctx.getImageData(0, 0, grid, grid);

  // Sample corners to detect uniform paper/solid background
  const cornerCoords = [
    [1, 1],
    [grid - 2, 1],
    [1, grid - 2],
    [grid - 2, grid - 2],
  ];
  let bgR = 0;
  let bgG = 0;
  let bgB = 0;
  let bgAlphaCount = 0;
  for (const [cx, cy] of cornerCoords) {
    const idx = (cy * grid + cx) * 4;
    if (data[idx + 3] > 200) {
      bgR += data[idx];
      bgG += data[idx + 1];
      bgB += data[idx + 2];
      bgAlphaCount++;
    }
  }
  const hasSolidBg = removeBackdrop && bgAlphaCount >= 3;
  const bgColor: Rgb = hasSolidBg
    ? {
        r: bgR / bgAlphaCount,
        g: bgG / bgAlphaCount,
        b: bgB / bgAlphaCount,
      }
    : { r: 255, g: 255, b: 255 };

  const fgMask = new Uint8Array(grid * grid);
  const fgPixels: Rgb[] = [];

  for (let y = 0; y < grid; y++) {
    for (let x = 0; x < grid; x++) {
      const i = y * grid + x;
      const idx = i * 4;
      const a = data[idx + 3];
      if (a < 80) continue;
      const px: Rgb = { r: data[idx], g: data[idx + 1], b: data[idx + 2] };
      if (hasSolidBg && colorDistSq(px, bgColor) < 22 * 22) {
        continue;
      }
      fgMask[i] = 1;
      fgPixels.push(px);
    }
  }

  let palette: Rgb[];
  if (style === 'gold') {
    palette = [
      { r: 122, g: 76, b: 18 },
      { r: 184, g: 132, b: 42 },
      { r: 230, g: 192, b: 102 },
    ];
  } else if (style === 'berry') {
    palette = [
      { r: 104, g: 24, b: 56 },
      { r: 158, g: 52, b: 92 },
      { r: 236, g: 136, b: 168 },
    ];
  } else if (style === 'dark') {
    palette = [
      { r: 58, g: 26, b: 40 },
      { r: 108, g: 64, b: 82 },
    ];
  } else {
    palette = quantizePalette(fgPixels, 6);
  }

  // Assign each foreground pixel to a palette layer
  const layerIds = new Int8Array(grid * grid).fill(-1);
  for (let i = 0; i < grid * grid; i++) {
    if (!fgMask[i]) continue;
    const idx = i * 4;
    const px: Rgb = { r: data[idx], g: data[idx + 1], b: data[idx + 2] };

    if (style === 'color') {
      let best = 0;
      let bestD = Infinity;
      for (let c = 0; c < palette.length; c++) {
        const d = colorDistSq(px, palette[c]);
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      layerIds[i] = best;
    } else {
      const lum = luminance(px);
      if (palette.length === 2) {
        layerIds[i] = lum < 135 ? 0 : 1;
      } else {
        layerIds[i] = lum < 108 ? 0 : lum < 178 ? 1 : 2;
      }
    }
  }

  // Scale into inner 100x100 square centered in 120x120 viewBox
  const pad = 10;
  const cell = 100 / grid;
  const fmt = (n: number) => Number(n.toFixed(2));

  // Build one merged SVG <path> per color using horizontal run-length rectangles
  const pathGroups: string[] = [];
  for (let c = 0; c < palette.length; c++) {
    const segs: string[] = [];
    for (let y = 0; y < grid; y++) {
      let x = 0;
      while (x < grid) {
        if (layerIds[y * grid + x] !== c) {
          x++;
          continue;
        }
        const startX = x;
        while (x < grid && layerIds[y * grid + x] === c) {
          x++;
        }
        const rx = fmt(pad + startX * cell);
        const ry = fmt(pad + y * cell);
        const rw = fmt((x - startX) * cell + 0.14);
        const rh = fmt(cell + 0.14);
        segs.push(`M${rx} ${ry}h${rw}v${rh}h-${rw}z`);
      }
    }
    if (segs.length > 0) {
      pathGroups.push(`<path fill="${rgbToHex(palette[c])}" d="${segs.join('')}"/>`);
    }
  }

  const ringStroke =
    style === 'berry'
      ? '#8C2D52'
      : style === 'dark'
      ? '#4A2535'
      : '#C9963B';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="240" height="240"><circle cx="60" cy="60" r="55" fill="#FFFDF8" fill-opacity="0.92" stroke="${ringStroke}" stroke-width="2.2"/><g>${pathGroups.join(
    ''
  )}</g></svg>`;
}
