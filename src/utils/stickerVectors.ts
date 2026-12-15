import {
  DecorativeStickerItem,
  StickerKind,
  StickerSlideScope,
} from '../types/story';
import { getBrandEmblemAssetUrl } from '../components/EmeraldGem';

export interface StickerCatalogMeta {
  kind: StickerKind;
  label: string;
  group: 'brand' | 'pastry' | 'bread';
  groupLabel: string;
  isImageAsset?: boolean;
  defaultSlide: StickerSlideScope;
  defaultX: number;
  defaultY: number;
  defaultScale: number;
  defaultRotation: number;
  defaultOpacity: number;
}

export const STICKER_CATALOG: StickerCatalogMeta[] = [
  // Official Yas Brand, Persian & English Luxury Patisserie Visuals
  {
    kind: 'yas-logo',
    label: 'آرم رسمی یاس',
    group: 'brand',
    groupLabel: 'نشان و تایپوگرافی یاس',
    isImageAsset: true,
    defaultSlide: 1,
    defaultX: 82,
    defaultY: 18,
    defaultScale: 1.0,
    defaultRotation: 0,
    defaultOpacity: 100,
  },
  {
    kind: 'yas-logo-vector',
    label: 'وکتور آرم یاس',
    group: 'brand',
    groupLabel: 'نشان و تایپوگرافی یاس',
    defaultSlide: 1,
    defaultX: 18,
    defaultY: 18,
    defaultScale: 1.0,
    defaultRotation: 0,
    defaultOpacity: 98,
  },
  {
    kind: 'yas-fa-wordmark',
    label: 'نشان فارسی یاس',
    group: 'brand',
    groupLabel: 'نشان و تایپوگرافی یاس',
    defaultSlide: 2,
    defaultX: 82,
    defaultY: 18,
    defaultScale: 1.0,
    defaultRotation: 0,
    defaultOpacity: 96,
  },
  {
    kind: 'yas-en-crest',
    label: 'طرح انگلیسی YAS طلایی',
    group: 'brand',
    groupLabel: 'طراحی انگلیسی YAS',
    defaultSlide: 3,
    defaultX: 82,
    defaultY: 18,
    defaultScale: 1.0,
    defaultRotation: 0,
    defaultOpacity: 96,
  },
  {
    kind: 'yas-en-monogram',
    label: 'طرح انگلیسی YAS کلاسیک',
    group: 'brand',
    groupLabel: 'طراحی انگلیسی YAS',
    defaultSlide: 3,
    defaultX: 18,
    defaultY: 18,
    defaultScale: 1.0,
    defaultRotation: 0,
    defaultOpacity: 96,
  },
  // Artisanal Pastry & Bread Vector Elements
  {
    kind: 'cake-slice',
    label: 'برش کیک ویترینی',
    group: 'pastry',
    groupLabel: 'المان شیرینی و کیک',
    defaultSlide: 1,
    defaultX: 17,
    defaultY: 75,
    defaultScale: 0.95,
    defaultRotation: -8,
    defaultOpacity: 95,
  },
  {
    kind: 'macaron-pair',
    label: 'ماکارون فرانسوی',
    group: 'pastry',
    groupLabel: 'المان شیرینی و کیک',
    defaultSlide: 3,
    defaultX: 83,
    defaultY: 74,
    defaultScale: 0.92,
    defaultRotation: 10,
    defaultOpacity: 94,
  },
  {
    kind: 'croissant',
    label: 'کروسان طلایی',
    group: 'bread',
    groupLabel: 'المان نان و شیرینی',
    defaultSlide: 1,
    defaultX: 83,
    defaultY: 75,
    defaultScale: 0.95,
    defaultRotation: 12,
    defaultOpacity: 94,
  },
  {
    kind: 'sourdough-loaf',
    label: 'نان ساوردو دست‌پز',
    group: 'bread',
    groupLabel: 'المان نان و شیرینی',
    defaultSlide: 2,
    defaultX: 16,
    defaultY: 57,
    defaultScale: 0.92,
    defaultRotation: -10,
    defaultOpacity: 92,
  },
  {
    kind: 'wheat-sheaf',
    label: 'خوشه گندم نانوایی',
    group: 'bread',
    groupLabel: 'المان نان و شیرینی',
    defaultSlide: 2,
    defaultX: 85,
    defaultY: 57,
    defaultScale: 0.95,
    defaultRotation: 14,
    defaultOpacity: 90,
  },
];

const VALID_STICKER_KINDS = new Set<string>(STICKER_CATALOG.map((s) => s.kind));

export function isValidStickerKind(kind: string): kind is StickerKind {
  return VALID_STICKER_KINDS.has(kind);
}

export function getStickerMeta(kind: StickerKind): StickerCatalogMeta {
  return (
    STICKER_CATALOG.find((item) => item.kind === kind) ?? STICKER_CATALOG[0]
  );
}

/**
 * Returns the static or custom image URL for raster-backed brand emblems.
 */
export function getStickerAssetUrl(
  kind: StickerKind,
  customLogoUrl?: string
): string | null {
  if (kind === 'yas-logo') {
    return getBrandEmblemAssetUrl(customLogoUrl);
  }
  return null;
}

export function extractInnerSvgBody(rawSvg?: string): string | null {
  if (!rawSvg) return null;
  const match = rawSvg.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
  return match ? match[1] : null;
}

export function createStickerFromKind(
  kind: StickerKind,
  overrides?: Partial<DecorativeStickerItem>
): DecorativeStickerItem {
  const meta = getStickerMeta(kind);
  return {
    id: `stk-${kind}`,
    kind,
    enabled: true,
    slides: meta.defaultSlide,
    x: meta.defaultX,
    y: meta.defaultY,
    scale: meta.defaultScale,
    rotation: meta.defaultRotation,
    opacity: meta.defaultOpacity,
    ...overrides,
  };
}

/**
 * Fresh stories start clean with no forced stickers until the user enables them.
 */
export function createDefaultStickers(): DecorativeStickerItem[] {
  return [];
}

export function isStickerVisibleOnSlide(
  sticker: DecorativeStickerItem,
  slideNumber: 1 | 2 | 3
): boolean {
  if (!sticker.enabled || !isValidStickerKind(sticker.kind)) return false;
  return sticker.slides === 'all' || sticker.slides === slideNumber;
}

/**
 * Pure vector inner markup (120x120 coordinate space) for Yas brand, Persian/English emblems, and pastry & bread stickers.
 */
export function getStickerInnerSvg(
  kind: StickerKind,
  uid: string,
  embeddedImageHref?: string,
  customVectorSvg?: string
): string {
  switch (kind) {
    case 'yas-logo':
      return `
        <defs>
          <clipPath id="${uid}-yas-clip">
            <circle cx="60" cy="60" r="52"/>
          </clipPath>
          <linearGradient id="${uid}-yas-ring" x1="10" y1="8" x2="110" y2="112" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#F2D488"/>
            <stop offset="50%" stop-color="#C9963B"/>
            <stop offset="100%" stop-color="#8A5A1A"/>
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r="54" fill="#FDF3E4" stroke="url(#${uid}-yas-ring)" stroke-width="2.4"/>
        ${
          embeddedImageHref
            ? `<image href="${embeddedImageHref}" x="8" y="8" width="104" height="104" preserveAspectRatio="xMidYMid slice" clip-path="url(#${uid}-yas-clip)"/>`
            : `<text x="60" y="68" text-anchor="middle" fill="#8C2D52" font-family="Vazirmatn, sans-serif" font-size="28" font-weight="900">یاس</text>`
        }
      `;

    case 'yas-logo-vector': {
      const customBody = extractInnerSvgBody(customVectorSvg);
      if (customBody) return customBody;
      return `
        <defs>
          <linearGradient id="${uid}-yv-gold" x1="10" y1="8" x2="112" y2="112" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#F3D68A"/>
            <stop offset="50%" stop-color="#C9963B"/>
            <stop offset="100%" stop-color="#8A5A1A"/>
          </linearGradient>
          <linearGradient id="${uid}-yv-rose" x1="25" y1="24" x2="96" y2="96" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#FAA9C0"/>
            <stop offset="55%" stop-color="#E86A92"/>
            <stop offset="100%" stop-color="#A62D58"/>
          </linearGradient>
          <linearGradient id="${uid}-yv-cream" x1="30" y1="30" x2="66" y2="62" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#FFFDF8"/>
            <stop offset="100%" stop-color="#F1CFA0"/>
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r="51" fill="#FFF9EE" fill-opacity="0.96" stroke="url(#${uid}-yv-gold)" stroke-width="2.8"/>
        <circle cx="60" cy="60" r="45.5" fill="none" stroke="url(#${uid}-yv-gold)" stroke-width="1.3" stroke-dasharray="2.1 2.7"/>
        <path d="M60 4 C62.5 8 63 11 60 15 C57 11 57.5 8 60 4 Z M54 11 C56.5 9.5 58.5 11 60 13 C61.5 11 63.5 9.5 66 11 C64 13.5 61.5 13.5 60 12.5 C58.5 13.5 56 13.5 54 11 Z" fill="url(#${uid}-yv-gold)"/>
        <path d="M60 116 C62.5 112 63 109 60 105 C57 109 57.5 112 60 116 Z M54 109 C56.5 110.5 58.5 109 60 107 C61.5 109 63.5 110.5 66 109 C64 106.5 61.5 106.5 60 107.5 C58.5 106.5 56 106.5 54 109 Z" fill="url(#${uid}-yv-gold)"/>
        <path d="M4 60 C8 57.5 11 57 15 60 C11 63 8 62.5 4 60 Z M11 54 C9.5 56.5 11 58.5 13 60 C11 61.5 9.5 63.5 11 66 C13.5 64 13.5 61.5 12.5 60 C13.5 58.5 13.5 56 11 54 Z" fill="url(#${uid}-yv-gold)"/>
        <path d="M116 60 C112 57.5 109 57 105 60 C109 63 112 62.5 116 60 Z M109 54 C110.5 56.5 109 58.5 107 60 C109 61.5 110.5 63.5 109 66 C106.5 64 106.5 61.5 107.5 60 C106.5 58.5 106.5 56 109 54 Z" fill="url(#${uid}-yv-gold)"/>
        <path d="M31 66 L36 82 C41 84 48 84 53 82 L57 65 L51 68 L44 65 L38 68 Z" fill="url(#${uid}-yv-gold)" stroke="#7E5015" stroke-width="1.2" stroke-linejoin="round"/>
        <path d="M37 68 L39 82 M44 66 L44 83 M51 68 L49 82" stroke="#FFF4D1" stroke-width="1.1" stroke-opacity="0.7"/>
        <path d="M27 61 C28 52 46 53 56 46 C61 42 60 39 58 37 C63 41 64 49 56 54 C46 60 33 58 27 61 Z" fill="url(#${uid}-yv-cream)" stroke="#9C6B23" stroke-width="1.2"/>
        <path d="M31 53 C34 45 48 45 53 38 C55 35 50 32 47 30 C46 36 39 39 34 45 C31 48 31 51 31 53 Z" fill="url(#${uid}-yv-rose)" stroke="#8A5A1A" stroke-width="1.2"/>
        <path d="M54 37 C49 33 48 29 51 28 C53 27 54 29 54 30 C54 29 55 27 57 28 C60 29 59 33 54 37 Z" fill="url(#${uid}-yv-rose)" stroke="#8A5A1A" stroke-width="1.1"/>
        <path d="M54 29 C54 23 57 19 61 18" fill="none" stroke="#9A681D" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M56 26 C59 22 63 22 65 24 C62 27 59 28 56 26 Z" fill="url(#${uid}-yv-gold)" stroke="#7E5015" stroke-width="0.9"/>
        <path d="M62 50 C59 60 44 63 32 63 C25 63 23 70 26 77 C30 87 43 91 53 86 C62 82 66 71 68 60 C72 60 77 56 80 48 C75 53 69 54 64 52 C63 63 60 77 51 82 C42 87 32 82 29 74 C27 69 30 66 35 66 C47 66 60 62 62 50 Z" fill="url(#${uid}-yv-rose)" stroke="#8A5A1A" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M93 26 C87 34 84 52 83 71 C83 78 88 82 94 79 C98 77 101 72 102 68 C99 72 95 74 92 73 C89 72 88 67 89 58 C90 45 93 34 96 27 Z" fill="url(#${uid}-yv-rose)" stroke="#8A5A1A" stroke-width="1.3" stroke-linejoin="round"/>
        <polygon points="85,84 89,88 85,92 81,88" fill="url(#${uid}-yv-rose)" stroke="#8A5A1A" stroke-width="1.1"/>
        <polygon points="94,84 98,88 94,92 90,88" fill="url(#${uid}-yv-rose)" stroke="#8A5A1A" stroke-width="1.1"/>
      `;
    }

    case 'yas-fa-wordmark':
      return `
        <defs>
          <linearGradient id="${uid}-yf-bg" x1="16" y1="12" x2="104" y2="108" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#8C2D52"/>
            <stop offset="100%" stop-color="#4A142B"/>
          </linearGradient>
          <linearGradient id="${uid}-yf-gold" x1="12" y1="12" x2="108" y2="108" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#F6DF98"/>
            <stop offset="50%" stop-color="#D4A143"/>
            <stop offset="100%" stop-color="#9A6A1E"/>
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r="52" fill="url(#${uid}-yf-bg)" stroke="url(#${uid}-yf-gold)" stroke-width="3"/>
        <circle cx="60" cy="60" r="46" fill="none" stroke="url(#${uid}-yf-gold)" stroke-width="1.1" stroke-dasharray="2.4 2.4" stroke-opacity="0.85"/>
        <!-- Top jasmine 5-petal star -->
        <g transform="translate(60 24)" fill="#F7E4AC">
          <ellipse cx="0" cy="-4.5" rx="2" ry="4"/>
          <ellipse cx="0" cy="-4.5" rx="2" ry="4" transform="rotate(72)"/>
          <ellipse cx="0" cy="-4.5" rx="2" ry="4" transform="rotate(144)"/>
          <ellipse cx="0" cy="-4.5" rx="2" ry="4" transform="rotate(216)"/>
          <ellipse cx="0" cy="-4.5" rx="2" ry="4" transform="rotate(288)"/>
          <circle cx="0" cy="0" r="2.2" fill="#F294B2"/>
        </g>
        <path d="M28 34 Q60 28 92 34" fill="none" stroke="url(#${uid}-yf-gold)" stroke-width="1.1" stroke-opacity="0.75"/>
        <text x="60" y="64" text-anchor="middle" fill="#FFF7E8" font-family="Lalezar, Vazirmatn, sans-serif" font-size="34" font-weight="400">یاس</text>
        <rect x="26" y="74" width="68" height="17" rx="8.5" fill="url(#${uid}-yf-gold)"/>
        <text x="60" y="86" text-anchor="middle" fill="#4A142B" font-family="Vazirmatn, sans-serif" font-size="10.5" font-weight="800">شیرینی یاس</text>
        <polygon points="60,96 63.5,99.5 60,103 56.5,99.5" fill="#F294B2"/>
      `;

    case 'yas-en-crest':
      return `
        <defs>
          <linearGradient id="${uid}-ye1-gold" x1="12" y1="8" x2="108" y2="112" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#F5DC94"/>
            <stop offset="50%" stop-color="#C9963B"/>
            <stop offset="100%" stop-color="#8A5A1A"/>
          </linearGradient>
          <linearGradient id="${uid}-ye1-rose" x1="30" y1="30" x2="90" y2="90" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#B03A64"/>
            <stop offset="100%" stop-color="#6B1B3B"/>
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r="52" fill="#FFF9F0" fill-opacity="0.97" stroke="url(#${uid}-ye1-gold)" stroke-width="3"/>
        <circle cx="60" cy="60" r="46" fill="none" stroke="url(#${uid}-ye1-gold)" stroke-width="1.1"/>
        <circle cx="60" cy="60" r="42" fill="none" stroke="#E8B8C8" stroke-width="1" stroke-dasharray="1.8 2.6"/>
        <!-- Top crown / fleur-de-lis -->
        <path d="M60 15 C62.5 19.5 62.5 22.5 60 26 C57.5 22.5 57.5 19.5 60 15 Z M52.5 23 C55.5 21 58 22.5 60 25 C62 22.5 64.5 21 67.5 23 C65.5 26 62 26 60 24.8 C58 26 54.5 26 52.5 23 Z" fill="url(#${uid}-ye1-gold)"/>
        <!-- Decorative horizontal lines -->
        <line x1="25" y1="42" x2="95" y2="42" stroke="url(#${uid}-ye1-gold)" stroke-width="0.9" stroke-opacity="0.7"/>
        <text x="60" y="69" text-anchor="middle" fill="url(#${uid}-ye1-rose)" font-family="Playfair Display, Georgia, serif" font-size="33" font-weight="700" letter-spacing="3.8">YAS</text>
        <line x1="25" y1="77" x2="51" y2="77" stroke="url(#${uid}-ye1-gold)" stroke-width="1"/>
        <polygon points="60,74 63,77 60,80 57,77" fill="#E86A92"/>
        <line x1="69" y1="77" x2="95" y2="77" stroke="url(#${uid}-ye1-gold)" stroke-width="1"/>
        <text x="60" y="90" text-anchor="middle" fill="#8A5A1A" font-family="Playfair Display, Georgia, serif" font-size="9.2" font-weight="600" letter-spacing="2.8">SWEETS</text>
        <!-- Heart cherry flourish at bottom -->
        <path d="M60 102 C56.5 99 56 96 58 95 C59.2 94.4 60 95.5 60 96.3 C60 95.5 60.8 94.4 62 95 C64 96 63.5 99 60 102 Z" fill="#E86A92"/>
      `;

    case 'yas-en-monogram':
      return `
        <defs>
          <linearGradient id="${uid}-ye2-gold" x1="14" y1="14" x2="106" y2="106" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#F3D68A"/>
            <stop offset="50%" stop-color="#C9963B"/>
            <stop offset="100%" stop-color="#8C5C1A"/>
          </linearGradient>
        </defs>
        <!-- Classic rounded-square gold-trimmed Yas emblem -->
        <rect x="12" y="12" width="96" height="96" rx="22" fill="#FDF5F8" fill-opacity="0.96" stroke="url(#${uid}-ye2-gold)" stroke-width="2.6"/>
        <rect x="18" y="18" width="84" height="84" rx="16" fill="none" stroke="#8C2D52" stroke-opacity="0.28" stroke-width="1.1"/>
        <!-- Corner gold diamonds -->
        <polygon points="60,15 63,18 60,21 57,18" fill="url(#${uid}-ye2-gold)"/>
        <polygon points="60,99 63,102 60,105 57,102" fill="url(#${uid}-ye2-gold)"/>
        <!-- Subtle giant italic Y watermark -->
        <text x="60" y="79" text-anchor="middle" fill="#F2C8D7" fill-opacity="0.58" font-family="Playfair Display, Georgia, serif" font-style="italic" font-size="72" font-weight="600">Y</text>
        <!-- Crisp foreground YAS wordmark -->
        <text x="60" y="65" text-anchor="middle" fill="#6F1F40" font-family="Playfair Display, Georgia, serif" font-size="29" font-weight="700" letter-spacing="4.2">YAS</text>
        <!-- Ornamental divider + subtle jasmine flower -->
        <line x1="28" y1="76" x2="50" y2="76" stroke="url(#${uid}-ye2-gold)" stroke-width="1.2"/>
        <circle cx="60" cy="76" r="3.2" fill="#8C2D52"/>
        <line x1="70" y1="76" x2="92" y2="76" stroke="url(#${uid}-ye2-gold)" stroke-width="1.2"/>
        <text x="60" y="92" text-anchor="middle" fill="#8A5A1A" font-family="Vazirmatn, sans-serif" font-size="10.5" font-weight="800">شیرینی یاس</text>
      `;

    case 'cake-slice':
      return `
        <defs>
          <linearGradient id="${uid}-ck-sponge" x1="26" y1="48" x2="94" y2="90" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#F6D794"/>
            <stop offset="100%" stop-color="#D9A354"/>
          </linearGradient>
          <linearGradient id="${uid}-ck-cream" x1="24" y1="36" x2="96" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#FFFDF8"/>
            <stop offset="100%" stop-color="#EFE4D2"/>
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r="51" fill="#FFFDF8" fill-opacity="0.94" stroke="#DEC9A8" stroke-width="2.2"/>
        <ellipse cx="60" cy="91" rx="38" ry="6.5" fill="#E8DFD1" stroke="#6B4423" stroke-width="2"/>
        <path d="M26 56 L92 48 L92 86 L26 86 Z" fill="url(#${uid}-ck-sponge)" stroke="#6B4423" stroke-width="2.3" stroke-linejoin="round"/>
        <path d="M26 67 L92 62 L92 69 L26 73 Z" fill="#FFFDF8"/>
        <path d="M26 73 L92 69 L92 73 L26 77 Z" fill="#C44569"/>
        <path d="M26 56 L66 36 L92 48 L26 56 Z" fill="url(#${uid}-ck-cream)" stroke="#6B4423" stroke-width="2.2" stroke-linejoin="round"/>
        <circle cx="48" cy="49" r="2.2" fill="#C48F36"/>
        <circle cx="59" cy="46" r="2" fill="#C48F36"/>
        <circle cx="72" cy="45" r="2.1" fill="#C48F36"/>
        <circle cx="64" cy="33" r="8.5" fill="#C43B5E" stroke="#7A1D35" stroke-width="2"/>
        <circle cx="61" cy="30" r="2.2" fill="#F8A5B8" fill-opacity="0.75"/>
        <path d="M68 25 C73 21, 78 23, 75 29 C71 30, 68 28, 68 25 Z" fill="#C48F36" stroke="#8A5A1A" stroke-width="1.3"/>
      `;

    case 'macaron-pair':
      return `
        <circle cx="60" cy="60" r="51" fill="#FFFDF8" fill-opacity="0.94" stroke="#DEC9A8" stroke-width="2.2"/>
        <g transform="translate(46 49) rotate(-14)">
          <rect x="-24" y="-12" width="48" height="11" rx="5.5" fill="#F29DB6" stroke="#7A2847" stroke-width="2"/>
          <rect x="-22" y="-2" width="44" height="5" rx="2" fill="#FFF9EC" stroke="#7A2847" stroke-width="1.4"/>
          <rect x="-24" y="2" width="48" height="10" rx="5" fill="#DE799A" stroke="#7A2847" stroke-width="2"/>
        </g>
        <g transform="translate(69 72) rotate(10)">
          <rect x="-25" y="-13" width="50" height="11.5" rx="5.8" fill="#E9C37E" stroke="#7E521A" stroke-width="2"/>
          <rect x="-23" y="-2" width="46" height="5.2" rx="2" fill="#FFF8EE" stroke="#7E521A" stroke-width="1.4"/>
          <rect x="-25" y="2.5" width="50" height="10.5" rx="5.2" fill="#D5A65A" stroke="#7E521A" stroke-width="2"/>
          <path d="M-13 -8 C-5 -10, 5 -10, 13 -8" fill="none" stroke="#FFF4E4" stroke-width="1.8" stroke-linecap="round"/>
        </g>
      `;

    case 'croissant':
      return `
        <defs>
          <linearGradient id="${uid}-cr-main" x1="20" y1="26" x2="102" y2="92" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#F5C97B"/>
            <stop offset="48%" stop-color="#D98A36"/>
            <stop offset="100%" stop-color="#9A5319"/>
          </linearGradient>
          <linearGradient id="${uid}-cr-hi" x1="36" y1="24" x2="80" y2="66" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#FCE4B3"/>
            <stop offset="100%" stop-color="#E49E48"/>
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r="51" fill="#FFFDF8" fill-opacity="0.94" stroke="#DEC9A8" stroke-width="2.2"/>
        <circle cx="60" cy="60" r="45" fill="none" stroke="#C89B5B" stroke-opacity="0.35" stroke-width="1.1" stroke-dasharray="3 3"/>
        <path d="M23 76 C19 64, 24 47, 36 39 C46 32, 74 32, 84 39 C96 47, 101 64, 97 76 C93 84, 83 84, 78 78 C72 71, 67 69, 60 69 C53 69, 48 71, 42 78 C37 84, 27 84, 23 76 Z" fill="url(#${uid}-cr-main)" stroke="#6B3710" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M44 36 C51 28, 69 28, 76 36 C80 48, 78 63, 73 72 C65 69, 55 69, 47 72 C42 63, 40 48, 44 36 Z" fill="url(#${uid}-cr-hi)" stroke="#6B3710" stroke-width="2.3" stroke-linejoin="round"/>
        <path d="M35 42 C31 53, 33 65, 39 74" fill="none" stroke="#6B3710" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M85 42 C89 53, 87 65, 81 74" fill="none" stroke="#6B3710" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M27 56 C24 63, 25 71, 29 76" fill="none" stroke="#6B3710" stroke-width="1.9" stroke-linecap="round"/>
        <path d="M93 56 C96 63, 95 71, 91 76" fill="none" stroke="#6B3710" stroke-width="1.9" stroke-linecap="round"/>
        <path d="M51 39 C56 35, 64 35, 69 39" fill="none" stroke="#FFF6E2" stroke-width="2.4" stroke-linecap="round" stroke-opacity="0.85"/>
        <path d="M52 50 C57 47, 63 47, 68 50" fill="none" stroke="#FFF6E2" stroke-width="1.8" stroke-linecap="round" stroke-opacity="0.65"/>
        <path d="M38 48 C36 53, 37 59, 39 63" fill="none" stroke="#FCE6BE" stroke-width="1.8" stroke-linecap="round" stroke-opacity="0.7"/>
      `;

    case 'wheat-sheaf':
      return `
        <defs>
          <linearGradient id="${uid}-wh-grain" x1="30" y1="16" x2="90" y2="98" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#F6DA98"/>
            <stop offset="55%" stop-color="#D29E47"/>
            <stop offset="100%" stop-color="#9A6B23"/>
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r="51" fill="#FFFDF8" fill-opacity="0.92" stroke="#D8C299" stroke-width="2.2"/>
        <path d="M36 100 C44 82, 54 62, 65 24" fill="none" stroke="#8F6321" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M46 100 C55 86, 66 72, 82 40" fill="none" stroke="#9B6E29" stroke-width="2.2" stroke-linecap="round"/>
        <ellipse cx="64" cy="23" rx="4.6" ry="8.5" transform="rotate(14 64 23)" fill="url(#${uid}-wh-grain)" stroke="#754D14" stroke-width="1.5"/>
        <ellipse cx="54" cy="33" rx="4.8" ry="9" transform="rotate(-24 54 33)" fill="url(#${uid}-wh-grain)" stroke="#754D14" stroke-width="1.5"/>
        <ellipse cx="69" cy="37" rx="4.8" ry="9" transform="rotate(34 69 37)" fill="url(#${uid}-wh-grain)" stroke="#754D14" stroke-width="1.5"/>
        <ellipse cx="48" cy="48" rx="5" ry="9.5" transform="rotate(-24 48 48)" fill="url(#${uid}-wh-grain)" stroke="#754D14" stroke-width="1.5"/>
        <ellipse cx="64" cy="52" rx="5" ry="9.5" transform="rotate(34 64 52)" fill="url(#${uid}-wh-grain)" stroke="#754D14" stroke-width="1.5"/>
        <ellipse cx="43" cy="64" rx="5" ry="9.5" transform="rotate(-22 43 64)" fill="url(#${uid}-wh-grain)" stroke="#754D14" stroke-width="1.5"/>
        <ellipse cx="59" cy="68" rx="5" ry="9.5" transform="rotate(34 59 68)" fill="url(#${uid}-wh-grain)" stroke="#754D14" stroke-width="1.5"/>
        <ellipse cx="83" cy="39" rx="4" ry="7.4" transform="rotate(26 83 39)" fill="url(#${uid}-wh-grain)" stroke="#754D14" stroke-width="1.4"/>
        <ellipse cx="75" cy="54" rx="4.2" ry="7.8" transform="rotate(42 75 54)" fill="url(#${uid}-wh-grain)" stroke="#754D14" stroke-width="1.4"/>
        <ellipse cx="70" cy="70" rx="4.2" ry="7.8" transform="rotate(46 70 70)" fill="url(#${uid}-wh-grain)" stroke="#754D14" stroke-width="1.4"/>
        <path d="M66 15 L69 9 M50 25 L46 18 M75 30 L81 24 M86 32 L92 26" stroke="#B68635" stroke-width="1.4" stroke-linecap="round"/>
        <path d="M37 86 C45 83, 52 85, 57 90" fill="none" stroke="#8C2D52" stroke-width="2.6" stroke-linecap="round"/>
      `;

    case 'sourdough-loaf':
      return `
        <defs>
          <linearGradient id="${uid}-sd-crust" x1="20" y1="30" x2="98" y2="92" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#E7B374"/>
            <stop offset="52%" stop-color="#B97335"/>
            <stop offset="100%" stop-color="#764118"/>
          </linearGradient>
          <linearGradient id="${uid}-sd-crumb" x1="40" y1="42" x2="78" y2="68" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#FFF5DE"/>
            <stop offset="100%" stop-color="#E8C690"/>
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r="51" fill="#FFFDF8" fill-opacity="0.94" stroke="#DEC9A8" stroke-width="2.2"/>
        <ellipse cx="60" cy="87" rx="37" ry="6" fill="#5C3618" fill-opacity="0.16"/>
        <path d="M21 76 C21 48, 37 33, 60 33 C83 33, 99 48, 99 76 C99 83, 91 87, 60 87 C29 87, 21 83, 21 76 Z" fill="url(#${uid}-sd-crust)" stroke="#5E3112" stroke-width="2.5" stroke-linejoin="round"/>
        <ellipse cx="59" cy="46" rx="23" ry="9" fill="#FFF9EC" fill-opacity="0.26"/>
        <path d="M39 51 C47 45, 57 44, 66 49 C57 54, 47 56, 39 51 Z" fill="url(#${uid}-sd-crumb)" stroke="#6D3915" stroke-width="1.8"/>
        <path d="M47 64 C57 58, 70 57, 81 62 C70 68, 57 69, 47 64 Z" fill="url(#${uid}-sd-crumb)" stroke="#6D3915" stroke-width="1.8"/>
        <path d="M31 66 C35 62, 41 61, 45 63" fill="none" stroke="#FCE7C4" stroke-width="2" stroke-linecap="round" stroke-opacity="0.7"/>
        <path d="M46 25 C44 21, 48 18, 46 14" fill="none" stroke="#B97A42" stroke-width="2" stroke-linecap="round" stroke-opacity="0.72"/>
        <path d="M60 23 C58 18, 62 15, 60 11" fill="none" stroke="#B97A42" stroke-width="2" stroke-linecap="round" stroke-opacity="0.82"/>
        <path d="M74 25 C72 21, 76 18, 74 14" fill="none" stroke="#B97A42" stroke-width="2" stroke-linecap="round" stroke-opacity="0.72"/>
      `;
  }
}

export function getStickerStandaloneSvg(
  kind: StickerKind,
  uid = `stk-${kind}`,
  embeddedImageHref?: string,
  customVectorSvg?: string
): string {
  if (kind === 'yas-logo-vector' && customVectorSvg?.trim()) {
    return customVectorSvg;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="240" height="240">${getStickerInnerSvg(
    kind,
    uid,
    embeddedImageHref,
    customVectorSvg
  )}</svg>`;
}
