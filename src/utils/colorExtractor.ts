import {
  ColorMood,
  ComputedSlideTheme,
  ComputedStoryPalette,
  ExtractedPalette,
  SlideGradientConfig,
  SlideGradientMap,
} from '../types/story';

export const DEFAULT_SLIDE_GRADIENT: SlideGradientConfig = {
  enabled: false,
  type: 'linear',
  angle: 155,
  startColor: '#6E4C2D',
  midColor: '#9C6B3B',
  useMidColor: false,
  endColor: '#3E2A1A',
  midpoint: 50,
  softGlow: true,
  glowColor: '#FFFFFF',
  glowIntensity: 35,
  glowPosition: 'top-right',
  bgVignette: 0,
};

export function createDefaultSlideGradients(): SlideGradientMap {
  return {
    1: { ...DEFAULT_SLIDE_GRADIENT },
    2: { ...DEFAULT_SLIDE_GRADIENT },
    3: { ...DEFAULT_SLIDE_GRADIENT },
  };
}

export function hexToRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex || '#000000');
  const clamped = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${clamped.toFixed(3)})`;
}

export function mixHexColors(hexA: string, hexB: string, ratio = 0.5): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const t = Math.max(0, Math.min(1, ratio));
  return rgbToHex({
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
  });
}

export function buildCssGradient(theme: ComputedSlideTheme): string {
  const midPct = Math.max(15, Math.min(85, Math.round(theme.gradientMidpoint)));
  if (theme.gradientType === 'radial') {
    if (theme.bgMid) {
      return `radial-gradient(circle at 50% 34%, ${theme.bgStart} 0%, ${theme.bgMid} ${midPct}%, ${theme.bgEnd} 100%)`;
    }
    const blendedMid = mixHexColors(theme.bgStart, theme.bgEnd, 0.5);
    return `radial-gradient(circle at 50% 34%, ${theme.bgStart} 0%, ${blendedMid} ${midPct}%, ${theme.bgEnd} 100%)`;
  }

  const angle = Math.round(theme.gradientAngle);
  if (theme.bgMid) {
    return `linear-gradient(${angle}deg, ${theme.bgStart} 0%, ${theme.bgMid} ${midPct}%, ${theme.bgEnd} 100%)`;
  }
  const blendedMid = mixHexColors(theme.bgStart, theme.bgEnd, 0.5);
  return `linear-gradient(${angle}deg, ${theme.bgStart} 0%, ${blendedMid} ${midPct}%, ${theme.bgEnd} 100%)`;
}

interface RGB {
  r: number;
  g: number;
  b: number;
}

interface HSL {
  h: number; // 0..360
  s: number; // 0..100
  l: number; // 0..100
}

export function hexToRgb(hex: string): RGB {
  const normalized = hex.replace('#', '').trim();
  const full =
    normalized.length === 3
      ? normalized
          .split('')
          .map((c) => c + c)
          .join('')
      : normalized.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex({ r, g, b }: RGB): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function rgbToHsl({ r, g, b }: RGB): HSL {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function hslToRgb({ h, s, l }: HSL): RGB {
  const hn = (((h % 360) + 360) % 360) / 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;

  if (sn === 0) {
    const gray = Math.round(ln * 255);
    return { r: gray, g: gray, b: gray };
  }

  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;

  return {
    r: Math.round(hue2rgb(p, q, hn + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, hn) * 255),
    b: Math.round(hue2rgb(p, q, hn - 1 / 3) * 255),
  };
}

export function hslToHex(hsl: HSL): string {
  return rgbToHex(hslToRgb(hsl));
}

function colorDistance(a: RGB, b: RGB): number {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/**
 * Extracts a rich, product-centered color palette directly from an image URL using HTML5 Canvas.
 */
export async function extractPaletteFromImage(imageUrl: string): Promise<ExtractedPalette> {
  return new Promise((resolve) => {
    const fallback: ExtractedPalette = {
      dominant: '#8B5E34',
      secondary: '#C89B6E',
      swatches: ['#8B5E34', '#C89B6E', '#593A1F', '#D9BC9A', '#3B2818'],
    };

    if (!imageUrl) {
      resolve(fallback);
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 72;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(fallback);
          return;
        }

        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        interface Bucket {
          rSum: number;
          gSum: number;
          bSum: number;
          weight: number;
          satSum: number;
        }

        const buckets = new Map<string, Bucket>();

        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            const idx = (y * size + x) * 4;
            const alpha = data[idx + 3];
            if (alpha < 180) continue;

            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            const hsl = rgbToHsl({ r, g, b });

            if (hsl.l > 94 || hsl.l < 6) continue;

            const dx = (x / size - 0.5) * 2;
            const dy = (y / size - 0.5) * 2;
            const distFromCenter = Math.sqrt(dx * dx + dy * dy);
            const spatialWeight = distFromCenter < 0.72 ? 2.4 : 0.7;

            const chromaBoost = 0.5 + (hsl.s / 100) * 2.2;
            const weight = spatialWeight * chromaBoost;

            const qr = Math.floor(r / 28);
            const qg = Math.floor(g / 28);
            const qb = Math.floor(b / 28);
            const key = `${qr}-${qg}-${qb}`;

            const existing = buckets.get(key);
            if (existing) {
              existing.rSum += r * weight;
              existing.gSum += g * weight;
              existing.bSum += b * weight;
              existing.weight += weight;
              existing.satSum += hsl.s * weight;
            } else {
              buckets.set(key, {
                rSum: r * weight,
                gSum: g * weight,
                bSum: b * weight,
                weight,
                satSum: hsl.s * weight,
              });
            }
          }
        }

        const candidates = Array.from(buckets.values())
          .map((bucket) => {
            const rgb: RGB = {
              r: bucket.rSum / bucket.weight,
              g: bucket.gSum / bucket.weight,
              b: bucket.bSum / bucket.weight,
            };
            const avgSat = bucket.satSum / bucket.weight;
            const score = bucket.weight * (0.75 + avgSat / 90);
            return { rgb, score };
          })
          .sort((a, b) => b.score - a.score);

        const picked: RGB[] = [];
        for (const c of candidates) {
          if (picked.length >= 5) break;
          const isDistinct = picked.every((p) => colorDistance(p, c.rgb) > 42);
          if (isDistinct) {
            picked.push(c.rgb);
          }
        }

        for (const c of candidates) {
          if (picked.length >= 5) break;
          const isDistinct = picked.every((p) => colorDistance(p, c.rgb) > 18);
          if (isDistinct) picked.push(c.rgb);
        }

        if (picked.length === 0) {
          resolve(fallback);
          return;
        }

        const swatches = picked.map(rgbToHex);
        const dominant = swatches[0];
        const secondary =
          swatches[1] ??
          hslToHex({
            ...rgbToHsl(picked[0]),
            l: Math.min(75, rgbToHsl(picked[0]).l + 18),
          });

        resolve({
          dominant,
          secondary,
          swatches,
        });
      } catch {
        resolve(fallback);
      }
    };
    img.onerror = () => resolve(fallback);
    img.src = imageUrl;
  });
}

function makeRichProductTheme(primaryHsl: HSL, secondaryHsl: HSL): ComputedSlideTheme {
  const bgStart = hslToHex({
    h: primaryHsl.h,
    s: Math.max(26, Math.min(54, primaryHsl.s * 0.82)),
    l: Math.max(22, Math.min(34, primaryHsl.l * 0.68)),
  });
  const bgEnd = hslToHex({
    h: secondaryHsl.s > 16 ? secondaryHsl.h : primaryHsl.h,
    s: Math.max(24, Math.min(50, primaryHsl.s * 0.78)),
    l: Math.max(15, Math.min(24, primaryHsl.l * 0.5)),
  });
  const accent = hslToHex({
    h: primaryHsl.h,
    s: Math.max(30, Math.min(68, primaryHsl.s)),
    l: 86,
  });

  return {
    bgStart,
    bgEnd,
    gradientType: 'linear',
    gradientAngle: 155,
    gradientMidpoint: 50,
    softGlow: true,
    glowColor: '#FFFFFF',
    glowIntensity: 22,
    glowPosition: 'top-right',
    bgVignette: 0,
    surface: 'rgba(255, 255, 255, 0.11)',
    surfaceStrong: 'rgba(255, 255, 255, 0.16)',
    border: 'rgba(255, 255, 255, 0.24)',
    frameBorder: 'rgba(255, 255, 255, 0.68)',
    textPrimary: '#FFFFFF',
    textSecondary: 'rgba(255, 255, 255, 0.82)',
    accent,
    accentText: hslToHex({ h: primaryHsl.h, s: 28, l: 14 }),
    isDark: true,
  };
}

function makeCrispWhiteContrastTheme(primaryHsl: HSL): ComputedSlideTheme {
  const deepInk = hslToHex({
    h: primaryHsl.h,
    s: Math.max(22, Math.min(52, primaryHsl.s * 0.75)),
    l: 19,
  });
  const mutedInk = hslToHex({
    h: primaryHsl.h,
    s: Math.max(14, Math.min(34, primaryHsl.s * 0.5)),
    l: 42,
  });
  const accent = hslToHex({
    h: primaryHsl.h,
    s: Math.max(32, Math.min(68, primaryHsl.s * 0.92)),
    l: 30,
  });
  const accentRgb = hexToRgb(accent);

  return {
    bgStart: '#FFFFFF',
    bgEnd: '#FAF9F6',
    gradientType: 'linear',
    gradientAngle: 155,
    gradientMidpoint: 50,
    softGlow: true,
    glowColor: '#FFFFFF',
    glowIntensity: 35,
    glowPosition: 'top-right',
    bgVignette: 0,
    surface: `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.055)`,
    surfaceStrong: `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.08)`,
    border: `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.18)`,
    frameBorder: `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.26)`,
    textPrimary: deepInk,
    textSecondary: mutedInk,
    accent,
    accentText: '#FFFFFF',
    isDark: false,
  };
}

function makeSoftTintTheme(primaryHsl: HSL, secondaryHsl: HSL): ComputedSlideTheme {
  const hue = secondaryHsl.s > 20 ? secondaryHsl.h : primaryHsl.h;
  const bgStart = hslToHex({
    h: hue,
    s: Math.max(20, Math.min(44, primaryHsl.s * 0.7)),
    l: 91,
  });
  const bgEnd = hslToHex({
    h: primaryHsl.h,
    s: Math.max(18, Math.min(40, primaryHsl.s * 0.64)),
    l: 84,
  });
  const accent = hslToHex({
    h: primaryHsl.h,
    s: Math.max(30, Math.min(66, primaryHsl.s * 0.9)),
    l: 25,
  });
  const textPrimary = hslToHex({
    h: primaryHsl.h,
    s: Math.min(30, primaryHsl.s * 0.5),
    l: 14,
  });
  const textSecondary = hslToHex({
    h: primaryHsl.h,
    s: Math.min(24, primaryHsl.s * 0.42),
    l: 34,
  });
  const accentRgb = hexToRgb(accent);

  return {
    bgStart,
    bgEnd,
    gradientType: 'linear',
    gradientAngle: 155,
    gradientMidpoint: 50,
    softGlow: true,
    glowColor: '#FFFFFF',
    glowIntensity: 35,
    glowPosition: 'top-right',
    bgVignette: 0,
    surface: 'rgba(255, 255, 255, 0.72)',
    surfaceStrong: 'rgba(255, 255, 255, 0.92)',
    border: `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.16)`,
    frameBorder: 'rgba(255, 255, 255, 0.88)',
    textPrimary,
    textSecondary,
    accent,
    accentText: '#FFFFFF',
    isDark: false,
  };
}

function makeDeepEspressoTheme(primaryHsl: HSL): ComputedSlideTheme {
  const bgStart = hslToHex({
    h: primaryHsl.h,
    s: Math.max(18, Math.min(42, primaryHsl.s * 0.65)),
    l: 14,
  });
  const bgEnd = hslToHex({
    h: primaryHsl.h,
    s: Math.max(16, Math.min(38, primaryHsl.s * 0.6)),
    l: 9,
  });
  const accent = hslToHex({
    h: primaryHsl.h,
    s: Math.max(38, Math.min(72, primaryHsl.s)),
    l: 80,
  });

  return {
    bgStart,
    bgEnd,
    gradientType: 'linear',
    gradientAngle: 155,
    gradientMidpoint: 50,
    softGlow: true,
    glowColor: '#FFFFFF',
    glowIntensity: 20,
    glowPosition: 'top-right',
    bgVignette: 0,
    surface: 'rgba(255, 255, 255, 0.08)',
    surfaceStrong: 'rgba(255, 255, 255, 0.13)',
    border: 'rgba(255, 255, 255, 0.18)',
    frameBorder: 'rgba(255, 255, 255, 0.58)',
    textPrimary: '#FAF8F5',
    textSecondary: 'rgba(250, 248, 245, 0.78)',
    accent,
    accentText: hslToHex({ h: primaryHsl.h, s: 24, l: 12 }),
    isDark: true,
  };
}

function perceptualLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function applyCustomGradientOverride(
  baseTheme: ComputedSlideTheme,
  custom?: SlideGradientConfig
): ComputedSlideTheme {
  if (!custom) {
    return baseTheme;
  }

  const atmospherePatch = {
    softGlow: custom.softGlow ?? baseTheme.softGlow,
    glowColor: custom.glowColor ?? baseTheme.glowColor,
    glowIntensity:
      typeof custom.glowIntensity === 'number'
        ? custom.glowIntensity
        : baseTheme.glowIntensity,
    glowPosition: custom.glowPosition ?? baseTheme.glowPosition,
    bgVignette:
      typeof custom.bgVignette === 'number'
        ? custom.bgVignette
        : baseTheme.bgVignette,
  };

  if (!custom.enabled) {
    return {
      ...baseTheme,
      ...atmospherePatch,
    };
  }

  const samples = [custom.startColor, custom.endColor];
  if (custom.useMidColor && custom.midColor) {
    samples.push(custom.midColor);
  }
  const avgLum =
    samples.reduce((sum, hex) => sum + perceptualLuminance(hex), 0) /
    samples.length;
  const isDark = avgLum < 142;

  const startHsl = rgbToHsl(hexToRgb(custom.startColor));

  if (isDark) {
    const accent = hslToHex({
      h: startHsl.h,
      s: Math.max(28, Math.min(68, startHsl.s)),
      l: 86,
    });
    return {
      bgStart: custom.startColor,
      bgMid: custom.useMidColor ? custom.midColor : undefined,
      bgEnd: custom.endColor,
      gradientType: custom.type,
      gradientAngle: custom.angle,
      gradientMidpoint: custom.midpoint,
      ...atmospherePatch,
      surface: 'rgba(255, 255, 255, 0.11)',
      surfaceStrong: 'rgba(255, 255, 255, 0.16)',
      border: 'rgba(255, 255, 255, 0.24)',
      frameBorder: 'rgba(255, 255, 255, 0.68)',
      textPrimary: '#FFFFFF',
      textSecondary: 'rgba(255, 255, 255, 0.84)',
      accent,
      accentText: hslToHex({ h: startHsl.h, s: 26, l: 13 }),
      isDark: true,
    };
  }

  const deepInk = hslToHex({
    h: startHsl.h,
    s: Math.max(18, Math.min(46, startHsl.s * 0.65)),
    l: 16,
  });
  const mutedInk = hslToHex({
    h: startHsl.h,
    s: Math.max(12, Math.min(34, startHsl.s * 0.48)),
    l: 38,
  });
  const accent = hslToHex({
    h: startHsl.h,
    s: Math.max(28, Math.min(66, startHsl.s * 0.9)),
    l: 26,
  });
  const accentRgb = hexToRgb(accent);

  return {
    bgStart: custom.startColor,
    bgMid: custom.useMidColor ? custom.midColor : undefined,
    bgEnd: custom.endColor,
    gradientType: custom.type,
    gradientAngle: custom.angle,
    gradientMidpoint: custom.midpoint,
    ...atmospherePatch,
    surface: 'rgba(255, 255, 255, 0.66)',
    surfaceStrong: 'rgba(255, 255, 255, 0.86)',
    border: `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.18)`,
    frameBorder: 'rgba(255, 255, 255, 0.86)',
    textPrimary: deepInk,
    textSecondary: mutedInk,
    accent,
    accentText: '#FFFFFF',
    isDark: false,
  };
}

/**
 * Generates 3 distinct yet harmoniously product-matched slide themes so Slides 1, 2, and 3
 * have intentional visual rhythm and contrast, optionally overridden by per-slide advanced gradients.
 */
export function buildStoryPalette(
  primaryHex: string,
  secondaryHex: string,
  mood: ColorMood,
  slideGradients?: SlideGradientMap
): ComputedStoryPalette {
  const primaryHsl = rgbToHsl(hexToRgb(primaryHex));
  const secondaryHsl = rgbToHsl(hexToRgb(secondaryHex || primaryHex));

  let base: ComputedStoryPalette;

  if (mood === 'contrast') {
    base = {
      slide1: makeRichProductTheme(primaryHsl, secondaryHsl),
      slide2: makeCrispWhiteContrastTheme(primaryHsl),
      slide3: makeSoftTintTheme(primaryHsl, secondaryHsl),
    };
  } else if (mood === 'soft') {
    base = {
      slide1: makeSoftTintTheme(primaryHsl, secondaryHsl),
      slide2: makeRichProductTheme(primaryHsl, secondaryHsl),
      slide3: makeCrispWhiteContrastTheme(primaryHsl),
    };
  } else {
    base = {
      slide1: makeDeepEspressoTheme(primaryHsl),
      slide2: makeCrispWhiteContrastTheme(primaryHsl),
      slide3: makeRichProductTheme(primaryHsl, secondaryHsl),
    };
  }

  return {
    slide1: applyCustomGradientOverride(base.slide1, slideGradients?.[1]),
    slide2: applyCustomGradientOverride(base.slide2, slideGradients?.[2]),
    slide3: applyCustomGradientOverride(base.slide3, slideGradients?.[3]),
  };
}

export function getSlideTheme(
  palette: ComputedStoryPalette,
  slideNumber: 1 | 2 | 3
): ComputedSlideTheme {
  if (slideNumber === 1) return palette.slide1;
  if (slideNumber === 2) return palette.slide2;
  return palette.slide3;
}
