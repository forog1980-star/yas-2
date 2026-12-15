import React, { useEffect, useMemo, useRef, useState } from 'react';
import DOMPurify from 'dompurify';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layers,
  Loader2,
  Palette,
  RotateCcw,
  Sliders,
  Sparkles,
  Type as TypeIcon,
  Upload,
  X,
} from 'lucide-react';
import {
  ComputedStoryPalette,
  DecorativeStickerItem,
  LayerVisibilityConfig,
  SlideImageTransform,
  StickerKind,
  StickerSlideScope,
  StoryProduct,
} from '../types/story';
import {
  DEFAULT_SLIDE_TRANSFORM,
  getSlideImageUrl,
  resolveSlideTransform,
} from '../data/presets';
import { getSlideTheme, hexToRgba, mixHexColors } from '../utils/colorExtractor';
import { downloadSlidePng, imageUrlToDataUrl } from '../utils/canvasExporter';
import { ResponsiveSlideFrame } from './ResponsiveSlideFrame';
import { StickerGraphic } from './DecorativeStickers';
import {
  calculateDiscountPercent,
  formatToman,
  toPersianDigits,
} from '../utils/persian';
import {
  STICKER_CATALOG,
  createStickerFromKind,
  getStickerAssetUrl,
  getStickerInnerSvg,
  getStickerMeta,
  isStickerVisibleOnSlide,
} from '../utils/stickerVectors';
import { getBrandEmblemAssetUrl } from './EmeraldGem';

interface EditableLayersDrawerProps {
  open: boolean;
  onClose: () => void;
  product: StoryProduct;
  onChange: (updater: (prev: StoryProduct) => StoryProduct) => void;
  onImageFileSelected: (file: File) => void;
  palette: ComputedStoryPalette;
}

interface ParsedLayer {
  index: number;
  id: string;
  label: string;
  visible: boolean;
  fillColor: string;
}

interface ParsedTextNode {
  index: number;
  text: string;
  fillColor: string;
}

const ALL_VISIBLE: LayerVisibilityConfig = {
  background: true,
  frame: true,
  brand: true,
  photo: true,
  stickers: true,
  text: true,
  priceOrButton: true,
};

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function sanitizeSvgMarkup(rawSvg: string): string {
  return DOMPurify.sanitize(rawSvg, {
    USE_PROFILES: { svg: true },
    ADD_ATTR: ['data-name', 'viewBox', 'preserveAspectRatio', 'href', 'clip-path'],
  });
}

function normalizeHexColor(input: string | null, fallback = '#292524'): string {
  if (!input) return fallback;
  const trimmed = input.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed;
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const [, a, b, c] = trimmed;
    return `#${a}${a}${b}${b}${c}${c}`;
  }
  return fallback;
}

function buildEmbeddedPhotoLayeredFile(
  slideNum: 1 | 2 | 3,
  product: StoryProduct,
  palette: ComputedStoryPalette,
  visibility: LayerVisibilityConfig,
  embeddedImageDataUrl: string | null,
  embeddedAssets: Record<string, string> = {}
): string {
  const theme = getSlideTheme(palette, slideNum);
  const t = resolveSlideTransform(product.slideTransforms?.[slideNum]);
  const radius = Math.round(Math.max(0, Math.min(36, t.radius)) * 2.8);
  const discountPct = calculateDiscountPercent(product.price, product.originalPrice);

  const showBrand =
    visibility.brand && (product.showBrandSignature || product.showEmeraldGem);
  const activeStickers = visibility.stickers
    ? (product.stickers ?? []).filter((s) => isStickerVisibleOnSlide(s, slideNum))
    : [];
  const onlyPhoto =
    visibility.photo &&
    !visibility.background &&
    !visibility.frame &&
    !showBrand &&
    activeStickers.length === 0 &&
    !visibility.text &&
    !visibility.priceOrButton;

  const topShift = showBrand && product.brandPosition === 'top' ? 86 : 0;
  const bottomReserve = showBrand && product.brandPosition === 'bottom' ? 86 : 0;

  const rawSlot = onlyPhoto
    ? { x: 0, y: 0, w: 1080, h: 1920, r: 0 }
    : slideNum === 1
    ? { x: 96, y: 128 + topShift, w: 888, h: 1360 - topShift - bottomReserve, r: radius }
    : slideNum === 2
    ? { x: 96, y: 128 + topShift, w: 888, h: 750 - Math.round((topShift + bottomReserve) * 0.5), r: radius }
    : { x: 96, y: 128 + topShift, w: 888, h: 810 - Math.round((topShift + bottomReserve) * 0.5), r: radius };

  const photoShape = t.photoShape ?? 'auto';
  const photoBorder = t.photoBorder ?? 'thin';
  const storyFrameStyle = product.storyFrameStyle ?? 'single';

  const photoBox = (() => {
    if (onlyPhoto || photoShape === 'auto') return rawSlot;
    const ratio =
      photoShape === 'rectangle'
        ? 4 / 3
        : photoShape === 'portrait'
        ? 3 / 4
        : photoShape === 'arch'
        ? 4 / 5
        : 1;
    const shrink = photoShape === 'circle' || photoShape === 'portrait' ? 0.92 : 1;
    let w = rawSlot.w * shrink;
    let h = w / ratio;
    if (h > rawSlot.h) {
      h = rawSlot.h;
      w = h * ratio;
    }
    const r =
      photoShape === 'circle'
        ? Math.round(Math.min(w, h) / 2)
        : photoShape === 'arch'
        ? Math.round(w / 2)
        : rawSlot.r;
    return {
      x: Math.round(rawSlot.x + (rawSlot.w - w) / 2),
      y: Math.round(rawSlot.y + (rawSlot.h - h) / 2),
      w: Math.round(w),
      h: Math.round(h),
      r,
    };
  })();

  const safeHref =
    embeddedImageDataUrl && embeddedImageDataUrl.startsWith('data:image/')
      ? embeddedImageDataUrl
      : '';

  const hasPhotoShadow = !onlyPhoto && t.shadowBlur > 0 && t.shadowOpacity > 0;
  const shadowFilterDef = hasPhotoShadow
    ? `<filter id="photoDropShadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="${Math.round(t.shadowOffsetY * 2.4)}" stdDeviation="${Math.round(
          t.shadowBlur * 1.4
        )}" flood-color="${t.shadowColor}" flood-opacity="${(t.shadowOpacity / 100).toFixed(2)}" />
      </filter>`
    : '';

  const photoStrokeAttr =
    onlyPhoto || photoBorder === 'none'
      ? ''
      : photoBorder === 'double'
      ? `stroke="#FFFFFF" stroke-width="8"`
      : photoBorder === 'thick'
      ? `stroke="${theme.border}" stroke-width="8"`
      : `stroke="${theme.border}" stroke-width="2"`;

  const photoLayer = visibility.photo
    ? `
    <g id="layer-photo" data-name="تصویر محصول"${
      hasPhotoShadow ? ' filter="url(#photoDropShadow)"' : ''
    }>
      ${
        safeHref
          ? `<image href="${safeHref}" x="${photoBox.x}" y="${photoBox.y}" width="${photoBox.w}" height="${photoBox.h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#photoClip)" />`
          : `<rect x="${photoBox.x}" y="${photoBox.y}" width="${photoBox.w}" height="${photoBox.h}" rx="${photoBox.r}" fill="${theme.surfaceStrong}" />`
      }
      ${
        t.vignette > 0
          ? `<rect x="${photoBox.x}" y="${photoBox.y}" width="${photoBox.w}" height="${photoBox.h}" rx="${photoBox.r}" fill="url(#photoVigGrad)" />`
          : ''
      }
      ${
        photoStrokeAttr
          ? `<rect x="${photoBox.x}" y="${photoBox.y}" width="${photoBox.w}" height="${photoBox.h}" rx="${photoBox.r}" fill="none" ${photoStrokeAttr} />`
          : ''
      }
    </g>`
    : '';

  const midStopPct = Math.max(15, Math.min(85, Math.round(theme.gradientMidpoint)));
  const midHex = theme.bgMid ?? mixHexColors(theme.bgStart, theme.bgEnd, 0.5);
  let bgGradDef = '';
  if (theme.gradientType === 'radial') {
    bgGradDef = `<radialGradient id="storyBgGrad" cx="50%" cy="34%" r="74%">
        <stop offset="0%" stop-color="${theme.bgStart}" />
        <stop offset="${midStopPct}%" stop-color="${midHex}" />
        <stop offset="100%" stop-color="${theme.bgEnd}" />
      </radialGradient>`;
  } else {
    const rad = ((theme.gradientAngle - 90) * Math.PI) / 180;
    const x1 = Math.round(50 - Math.cos(rad) * 50);
    const y1 = Math.round(50 - Math.sin(rad) * 50);
    const x2 = Math.round(50 + Math.cos(rad) * 50);
    const y2 = Math.round(50 + Math.sin(rad) * 50);
    bgGradDef = `<linearGradient id="storyBgGrad" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%">
        <stop offset="0%" stop-color="${theme.bgStart}" />
        <stop offset="${midStopPct}%" stop-color="${midHex}" />
        <stop offset="100%" stop-color="${theme.bgEnd}" />
      </linearGradient>`;
  }

  const photoVigDef =
    t.vignette > 0
      ? `<radialGradient id="photoVigGrad" cx="50%" cy="50%" r="65%">
          <stop offset="45%" stop-color="rgba(12,8,5,0)" />
          <stop offset="100%" stop-color="${hexToRgba('#0C0805', (t.vignette / 100) * 0.78)}" />
        </radialGradient>`
      : '';

  const bgVigDef =
    theme.bgVignette > 0
      ? `<radialGradient id="bgVigGrad" cx="50%" cy="48%" r="68%">
          <stop offset="45%" stop-color="rgba(12,8,5,0)" />
          <stop offset="100%" stop-color="${hexToRgba('#0C0805', (theme.bgVignette / 100) * 0.68)}" />
        </radialGradient>`
      : '';

  const bgLayer = visibility.background
    ? `<g id="layer-background" data-name="پس‌زمینه گرادینت">
        <rect x="0" y="0" width="1080" height="1920" fill="url(#storyBgGrad)" />
        ${theme.bgVignette > 0 ? '<rect x="0" y="0" width="1080" height="1920" fill="url(#bgVigGrad)" />' : ''}
      </g>`
    : `<g id="layer-background" data-name="پس‌زمینه ساده"><rect x="0" y="0" width="1080" height="1920" fill="#FFFFFF" /></g>`;

  const frameLayer =
    visibility.frame && storyFrameStyle !== 'none'
      ? `<g id="layer-outer-frame" data-name="قاب دور استوری">
          <rect x="44" y="44" width="992" height="1832" rx="38" fill="none" stroke="${theme.frameBorder}" stroke-width="${
          storyFrameStyle === 'bold' ? '8' : '4'
        }"${storyFrameStyle === 'dashed' ? ' stroke-dasharray="16 12"' : ''} />
          ${
            storyFrameStyle === 'double'
              ? `<rect x="58" y="58" width="964" height="1804" rx="28" fill="none" stroke="${theme.frameBorder}" stroke-width="2.5" opacity="0.65" />`
              : ''
          }
        </g>`
      : '';

  let contentLayers = '';
  if (slideNum === 1 && visibility.text) {
    contentLayers += `
      <g id="layer-title" data-name="نام محصول">
        <text x="540" y="1640" text-anchor="middle" fill="${theme.textPrimary}" font-family="Vazirmatn, sans-serif" font-size="66" font-weight="800">${escapeXml(product.name || 'نام محصول')}</text>
      </g>`;
  }

  if (slideNum === 2) {
    if (visibility.text) {
      contentLayers += `
        <g id="layer-title" data-name="نام و وزن محصول">
          <text x="540" y="1025" text-anchor="middle" fill="${theme.textPrimary}" font-family="Vazirmatn, sans-serif" font-size="50" font-weight="800">${escapeXml(product.name || 'نام محصول')}</text>
          <text x="540" y="1095" text-anchor="middle" fill="${theme.textSecondary}" font-family="Vazirmatn, sans-serif" font-size="34" font-weight="600">${escapeXml(product.unitLabel || '')}</text>
        </g>`;
    }
    if (visibility.priceOrButton) {
      contentLayers += `
        <g id="layer-price-card" data-name="کارت قیمت">
          <rect x="96" y="1170" width="888" height="420" rx="38" fill="${theme.surfaceStrong}" stroke="${theme.border}" stroke-width="2" />
          ${
            discountPct
              ? `<text x="540" y="1245" text-anchor="middle" fill="${theme.accent}" font-family="Vazirmatn, sans-serif" font-size="34" font-weight="700">قیمت با ${toPersianDigits(discountPct)}٪ تخفیف</text>`
              : ''
          }
          <text x="540" y="1405" text-anchor="middle" fill="${theme.textPrimary}" font-family="Vazirmatn, sans-serif" font-size="120" font-weight="900">${escapeXml(formatToman(product.price))}</text>
          <text x="540" y="1500" text-anchor="middle" fill="${theme.accent}" font-family="Vazirmatn, sans-serif" font-size="42" font-weight="700">تومان</text>
        </g>`;
    }
  }

  if (slideNum === 3) {
    if (visibility.text) {
      contentLayers += `
        <g id="layer-cta-copy" data-name="تیتر سفارش">
          <text x="540" y="1140" text-anchor="middle" fill="${theme.textPrimary}" font-family="Vazirmatn, sans-serif" font-size="60" font-weight="800">${escapeXml(product.ctaHeadline || 'همین حالا گرم و تازه سفارش دهید')}</text>
          <text x="540" y="1225" text-anchor="middle" fill="${theme.textSecondary}" font-family="Vazirmatn, sans-serif" font-size="34" font-weight="500">${escapeXml(product.ctaSubtext || '')}</text>
        </g>`;
    }
    if (visibility.priceOrButton) {
      contentLayers += `
        <g id="layer-order-button" data-name="دکمه سفارش آنلاین">
          <rect x="116" y="1350" width="848" height="160" rx="34" fill="${theme.accent}" />
          <text x="540" y="1446" text-anchor="middle" fill="${theme.accentText}" font-family="Vazirmatn, sans-serif" font-size="48" font-weight="800">${escapeXml(product.linkStickerLabel || 'سفارش آنلاین')}</text>
        </g>`;
    }
  }

  const brandY = product.brandPosition === 'top' ? 128 : 1798;
  const gemHref = embeddedAssets['__brand_gem__'] ?? '';
  const brandLayer = showBrand
    ? `<g id="layer-brand" data-name="امضای شیرینی یاس">
        ${
          product.showEmeraldGem
            ? gemHref
              ? `<image href="${gemHref}" x="${product.showBrandSignature ? 668 : 516}" y="${brandY - 24}" width="48" height="48" preserveAspectRatio="xMidYMid meet" />`
              : `<g transform="translate(${product.showBrandSignature ? 672 : 518}, ${brandY - 24}) scale(0.75)">
                  <circle cx="32" cy="32" r="28" fill="#FFFDF8" stroke="#D4AF37" stroke-width="2.5" />
                  <circle cx="32" cy="32" r="8" fill="#B8794B" />
                 </g>`
            : ''
        }
        ${
          product.showBrandSignature
            ? `<text x="${product.showEmeraldGem ? 510 : 540}" y="${brandY + 10}" text-anchor="middle" fill="${theme.textPrimary}" font-family="Vazirmatn, sans-serif" font-size="34" font-weight="800">${escapeXml(product.shopName || 'شیرینی یاس')}</text>`
            : ''
        }
      </g>`
    : '';

  const stickerLayers = activeStickers
    .map((stk) => {
      const meta = getStickerMeta(stk.kind);
      const cx = Math.round((stk.x / 100) * 1080);
      const cy = Math.round((stk.y / 100) * 1920);
      const baseRatio = 0.205;
      const scaleFactor = ((1080 * baseRatio) / 120) * stk.scale;
      const opacityVal = (Math.max(0.15, Math.min(1, stk.opacity / 100))).toFixed(2);
      const inner = getStickerInnerSvg(stk.kind, `svg-${stk.id}`, embeddedAssets[stk.kind]);
      return `
    <g id="layer-sticker-${escapeXml(stk.kind)}" data-name="استیکر: ${escapeXml(meta.label)}" opacity="${opacityVal}" transform="translate(${cx}, ${cy}) rotate(${stk.rotation}) scale(${scaleFactor.toFixed(3)}) translate(-60, -60)">
      ${inner}
    </g>`;
    })
    .join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920" width="1080" height="1920">
    <defs>
      ${bgGradDef}
      ${photoVigDef}
      ${bgVigDef}
      ${shadowFilterDef}
      <clipPath id="photoClip">
        <rect x="${photoBox.x}" y="${photoBox.y}" width="${photoBox.w}" height="${photoBox.h}" rx="${photoBox.r}" />
      </clipPath>
    </defs>
    ${bgLayer}
    ${frameLayer}
    ${brandLayer}
    ${photoLayer}
    ${contentLayers}
    ${stickerLayers}
  </svg>`;
}

export const EditableLayersDrawer: React.FC<EditableLayersDrawerProps> = ({
  open,
  onClose,
  product,
  onChange,
  onImageFileSelected,
  palette,
}) => {
  const [activeMode, setActiveMode] = useState<'studio' | 'ai'>('studio');
  const [activeSlide, setActiveSlide] = useState<1 | 2 | 3>(1);
  const [visibility, setVisibility] = useState<LayerVisibilityConfig>(ALL_VISIBLE);
  const [isExporting, setIsExporting] = useState<null | 'png' | 'layered'>(null);
  const [expandedStickerKind, setExpandedStickerKind] = useState<StickerKind | null>(
    'cake-slice'
  );

  // AI generated editable layer state
  const [aiSvgMarkup, setAiSvgMarkup] = useState<string>('');
  const [aiPrompt, setAiPrompt] = useState<string>('');
  const [includeProductPhoto, setIncludeProductPhoto] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const aiContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setAiPrompt(
        `طرح گرافیکی لایه‌ای و تمیز برای «${product.name || 'محصول شیرینی و نان'}» با قاب مدرن و رنگ‌های گرم`
      );
    }
  }, [open, product.name]);

  useEffect(() => {
    const el = aiContainerRef.current;
    if (!el || !aiSvgMarkup) return;
    el.innerHTML = sanitizeSvgMarkup(aiSvgMarkup);
    const svgEl = el.querySelector('svg');
    if (svgEl) {
      svgEl.setAttribute('width', '100%');
      svgEl.setAttribute('height', '100%');
      svgEl.style.display = 'block';
    }
  }, [aiSvgMarkup]);

  const currentTransform =
    product.slideTransforms?.[activeSlide] ?? DEFAULT_SLIDE_TRANSFORM;

  const updateSlideTransform = (patch: Partial<SlideImageTransform>) => {
    onChange((prev) => ({
      ...prev,
      slideTransforms: {
        ...prev.slideTransforms,
        [activeSlide]: {
          ...(prev.slideTransforms?.[activeSlide] ?? DEFAULT_SLIDE_TRANSFORM),
          ...patch,
        },
      },
    }));
  };

  const resetSlideTransform = () => {
    updateSlideTransform({ ...DEFAULT_SLIDE_TRANSFORM });
  };

  const toggleVis = (key: keyof LayerVisibilityConfig) => {
    setVisibility((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const applyPresetVisibility = (preset: 'all' | 'photo-only' | 'bg-only' | 'none') => {
    if (preset === 'all') {
      setVisibility(ALL_VISIBLE);
    } else if (preset === 'photo-only') {
      setVisibility({
        background: false,
        frame: false,
        brand: false,
        photo: true,
        stickers: false,
        text: false,
        priceOrButton: false,
      });
    } else if (preset === 'bg-only') {
      setVisibility({
        background: true,
        frame: false,
        brand: false,
        photo: false,
        stickers: false,
        text: false,
        priceOrButton: false,
      });
    } else {
      setVisibility({
        background: false,
        frame: false,
        brand: false,
        photo: false,
        stickers: false,
        text: false,
        priceOrButton: false,
      });
    }
  };

  const stickers = product.stickers ?? [];

  const handleToggleLayerSticker = (kind: StickerKind) => {
    const existing = stickers.find((s) => s.kind === kind);
    if (existing) {
      const nextEnabled = !existing.enabled;
      onChange((prev) => ({
        ...prev,
        stickers: (prev.stickers ?? []).map((s) =>
          s.kind === kind
            ? {
                ...s,
                enabled: nextEnabled,
                slides: nextEnabled ? activeSlide : s.slides,
              }
            : s
        ),
      }));
      if (nextEnabled) {
        setVisibility((v) => ({ ...v, stickers: true }));
        setExpandedStickerKind(kind);
      }
    } else {
      onChange((prev) => ({
        ...prev,
        stickers: [
          ...(prev.stickers ?? []),
          createStickerFromKind(kind, { slides: activeSlide }),
        ],
      }));
      setVisibility((v) => ({ ...v, stickers: true }));
      setExpandedStickerKind(kind);
    }
  };

  const handleUpdateLayerSticker = (
    kind: StickerKind,
    patch: Partial<DecorativeStickerItem>
  ) => {
    onChange((prev) => ({
      ...prev,
      stickers: (prev.stickers ?? []).map((s) =>
        s.kind === kind ? { ...s, ...patch } : s
      ),
    }));
  };

  const handleDownloadPngWithLayers = async () => {
    if (isExporting) return;
    setIsExporting('png');
    try {
      await downloadSlidePng(activeSlide, product, palette, visibility);
    } finally {
      setIsExporting(null);
    }
  };

  const handleDownloadLayeredFile = async () => {
    if (isExporting) return;
    setIsExporting('layered');
    try {
      const dataUrl = await imageUrlToDataUrl(getSlideImageUrl(product, activeSlide));
      const embeddedAssets: Record<string, string> = {};
      if (product.showEmeraldGem) {
        const emblemSrc = getBrandEmblemAssetUrl();
        const gemUrl = emblemSrc ? await imageUrlToDataUrl(emblemSrc, true) : null;
        if (gemUrl) embeddedAssets['__brand_gem__'] = gemUrl;
      }
      const slideStickers = (product.stickers ?? []).filter((s) =>
        isStickerVisibleOnSlide(s, activeSlide)
      );
      await Promise.all(
        slideStickers.map(async (stk) => {
          const assetUrl = getStickerAssetUrl(stk.kind);
          if (!assetUrl) return;
          const converted = await imageUrlToDataUrl(assetUrl, true);
          if (converted) embeddedAssets[stk.kind] = converted;
        })
      );

      const raw = buildEmbeddedPhotoLayeredFile(
        activeSlide,
        product,
        palette,
        visibility,
        dataUrl,
        embeddedAssets
      );
      const clean = sanitizeSvgMarkup(raw);
      const blob = new Blob([clean], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const safeName = (product.name || 'story').trim().replace(/\s+/g, '-').slice(0, 28);
      link.download = `${safeName}-slide-${activeSlide}-layers.svg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } finally {
      setIsExporting(null);
    }
  };

  // Parsed AI layers when user generates custom AI layered graphics
  const { aiLayers, aiTextNodes } = useMemo(() => {
    if (!aiSvgMarkup) return { aiLayers: [] as ParsedLayer[], aiTextNodes: [] as ParsedTextNode[] };
    const parser = new DOMParser();
    const doc = parser.parseFromString(sanitizeSvgMarkup(aiSvgMarkup), 'image/svg+xml');
    const svg = doc.querySelector('svg');
    if (!svg) return { aiLayers: [] as ParsedLayer[], aiTextNodes: [] as ParsedTextNode[] };

    const gNodes = Array.from(svg.children).filter(
      (node) => node.tagName.toLowerCase() === 'g'
    );
    const parsedLayers: ParsedLayer[] = gNodes.map((g, index) => {
      const id = g.getAttribute('id') || `layer-${index + 1}`;
      const label =
        g.getAttribute('data-name') ||
        g.getAttribute('aria-label') ||
        id.replace(/^layer-/, '').replace(/[-_]/g, ' ');
      const visible = g.getAttribute('display') !== 'none';
      const firstShape = g.querySelector('rect, path, circle, ellipse, polygon, text');
      const fillColor = normalizeHexColor(
        firstShape?.getAttribute('fill') || firstShape?.getAttribute('stroke') || null
      );
      return { index, id, label, visible, fillColor };
    });

    const tNodes = Array.from(svg.querySelectorAll('text'));
    const parsedTexts: ParsedTextNode[] = tNodes.map((t, index) => ({
      index,
      text: t.textContent || '',
      fillColor: normalizeHexColor(t.getAttribute('fill'), '#171715'),
    }));

    return { aiLayers: parsedLayers, aiTextNodes: parsedTexts };
  }, [aiSvgMarkup]);

  const mutateAiSvg = (mutator: (svg: SVGSVGElement) => void) => {
    if (!aiSvgMarkup) return;
    const parser = new DOMParser();
    const doc = parser.parseFromString(sanitizeSvgMarkup(aiSvgMarkup), 'image/svg+xml');
    const svg = doc.querySelector('svg');
    if (!svg) return;
    mutator(svg);
    const serialized = new XMLSerializer().serializeToString(svg);
    setAiSvgMarkup(sanitizeSvgMarkup(serialized));
  };

  const handleGenerateAiLayers = async () => {
    if (!aiPrompt.trim() || isGenerating) return;
    setIsGenerating(true);
    setErrorMessage(null);

    try {
      let imageDataUrl: string | undefined;
      if (includeProductPhoto) {
        const converted = await imageUrlToDataUrl(getSlideImageUrl(product, activeSlide));
        if (converted) imageDataUrl = converted;
      }

      const res = await fetch('/api/layers/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: aiPrompt.trim(),
          aspectRatio: '9:16',
          imageDataUrl,
        }),
      });

      const data = (await res.json()) as { svg?: string; error?: string };
      if (!res.ok || !data.svg) {
        setErrorMessage(
          data.error || 'تولید لایه‌های هوشمند ناموفق بود. لطفاً تنظیمات کلید API را بررسی کنید.'
        );
        return;
      }

      setAiSvgMarkup(sanitizeSvgMarkup(data.svg));
    } catch {
      setErrorMessage('خطا در برقراری ارتباط با سرور برای ساخت لایه‌ها.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadAiFile = () => {
    if (!aiSvgMarkup) return;
    const clean = sanitizeSvgMarkup(aiSvgMarkup);
    const blob = new Blob([clean], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'custom-layered-design.svg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (!open) return null;

  const layerItems: Array<{
    key: keyof LayerVisibilityConfig;
    label: string;
    showOnSlide?: boolean;
  }> = [
    { key: 'background', label: 'پس‌زمینه رنگی', showOnSlide: true },
    { key: 'frame', label: 'قاب دور استوری', showOnSlide: true },
    { key: 'brand', label: 'امضای «شیرینی یاس» و نشان برند', showOnSlide: true },
    { key: 'stickers', label: 'عناصر بصری و المان‌های شیرینی و نان', showOnSlide: true },
    { key: 'photo', label: 'تصویر محصول', showOnSlide: true },
    {
      key: 'text',
      label: activeSlide === 1 ? 'نام محصول' : activeSlide === 2 ? 'نام و وزن محصول' : 'تیتر دعوت به سفارش',
      showOnSlide: true,
    },
    {
      key: 'priceOrButton',
      label: activeSlide === 2 ? 'کارت قیمت و تخفیف' : 'دکمه سفارش آنلاین',
      showOnSlide: activeSlide !== 1,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="ویرایشگر لایه‌ها و تصویر"
      onClick={onClose}
    >
      <aside
        dir="rtl"
        className="flex h-full w-full max-w-[960px] flex-col bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#113B2E] bg-[#174C3C] px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Layers className="h-5 w-5 text-[#DCE8DF]" />
            <div>
              <h2 className="text-base font-extrabold text-white">
                ویرایشگر لایه‌ها و تنظیمات تصویر
              </h2>
              <p className="text-xs text-white/80">
                هر لایه را جداگانه روشن یا خاموش کنید، نور و کادر هر اسلاید را مستقل تنظیم کنید و خروجی بگیرید
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-lg bg-white/12 p-0.5">
              <button
                type="button"
                onClick={() => setActiveMode('studio')}
                className={`h-8 rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeMode === 'studio'
                    ? 'bg-white text-[#174C3C] shadow-xs'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                لایه‌ها و تصویر
              </button>
              <button
                type="button"
                onClick={() => setActiveMode('ai')}
                className={`flex h-8 items-center gap-1 rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeMode === 'ai'
                    ? 'bg-white text-[#174C3C] shadow-xs'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                طراحی لایه‌ای هوشمند
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/15 hover:text-white"
              aria-label="بستن"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* ============================================================
            MODE 1: STUDIO LAYERS + LIVE PHOTO PREVIEW + IMAGE CONTROLS
           ============================================================ */}
        {activeMode === 'studio' && (
          <div className="grid flex-1 grid-cols-1 overflow-y-auto md:grid-cols-12">
            {/* Live Preview Column with Real Product Photo */}
            <div className="flex flex-col items-center justify-between gap-4 border-b border-[#DDD4C8] bg-[#F2EFEA] p-5 md:sticky md:top-0 md:col-span-5 md:self-start md:border-b-0 md:border-l">
              <div className="w-full space-y-3.5">
                <div className="grid w-full grid-cols-3 gap-1 rounded-lg bg-[#E1DAD0] p-1">
                  {([1, 2, 3] as const).map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setActiveSlide(num)}
                      className={`h-8 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                        activeSlide === num
                          ? 'bg-white text-[#49382F] shadow-xs'
                          : 'text-[#73685E] hover:text-[#49382F]'
                      }`}
                    >
                      اسلاید {toPersianDigits(num)}
                    </button>
                  ))}
                </div>

                <div className="mx-auto w-full max-w-[min(265px,calc((100dvh-18.5rem)*9/16))] min-w-[160px] overflow-hidden rounded-[20px] shadow-md ring-1 ring-black/10">
                  <ResponsiveSlideFrame
                    slideNumber={activeSlide}
                    product={product}
                    theme={getSlideTheme(palette, activeSlide)}
                    visibility={visibility}
                  />
                </div>
              </div>

              <div className="flex w-full max-w-[290px] flex-col gap-2">
                <button
                  type="button"
                  onClick={handleDownloadPngWithLayers}
                  disabled={isExporting !== null}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#174C3C] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#113B2E] disabled:opacity-50 whitespace-nowrap"
                >
                  <Download className="h-4 w-4" />
                  {isExporting === 'png'
                    ? 'در حال ساخت تصویر...'
                    : `دانلود تصویر اسلاید ${toPersianDigits(activeSlide)} (PNG)`}
                </button>

                <button
                  type="button"
                  onClick={handleDownloadLayeredFile}
                  disabled={isExporting !== null}
                  className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-[#DDD4C8] bg-white px-4 text-xs font-semibold text-[#49382F] transition-colors hover:bg-[#F7F4EF] disabled:opacity-50 whitespace-nowrap"
                >
                  <Layers className="h-3.5 w-3.5" />
                  {isExporting === 'layered'
                    ? 'در حال آماده‌سازی فایل...'
                    : 'دانلود فایل لایه‌ای (با عکس محصول)'}
                </button>
              </div>
            </div>

            {/* Right Controls Column: Layer Isolation + Rich Photo Adjustments */}
            <div className="flex flex-col gap-6 overflow-y-auto p-6 md:col-span-7">
              {/* Quick Isolation Presets */}
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Eye className="h-4 w-4 text-[#49382F]" />
                    <h3 className="text-xs font-bold text-[#49382F]">
                      انتخاب سریع لایه‌های قابل نمایش
                    </h3>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <button
                    type="button"
                    onClick={() => applyPresetVisibility('all')}
                    className="h-9 rounded-lg border border-[#DDD4C8] bg-white px-2.5 text-xs font-semibold text-[#49382F] transition-colors hover:border-[#174C3C] whitespace-nowrap"
                  >
                    نمایش همه
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPresetVisibility('photo-only')}
                    className="h-9 rounded-lg border border-[#DDD4C8] bg-white px-2.5 text-xs font-semibold text-[#49382F] transition-colors hover:border-[#174C3C] whitespace-nowrap"
                  >
                    فقط عکس خالی
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPresetVisibility('bg-only')}
                    className="h-9 rounded-lg border border-[#DDD4C8] bg-white px-2.5 text-xs font-semibold text-[#49382F] transition-colors hover:border-[#174C3C] whitespace-nowrap"
                  >
                    فقط پس‌زمینه
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPresetVisibility('none')}
                    className="h-9 rounded-lg border border-[#DDD4C8] bg-white px-2.5 text-xs font-semibold text-[#73685E] transition-colors hover:border-red-300 hover:text-red-700 whitespace-nowrap"
                  >
                    برداشتن همه
                  </button>
                </div>

                {/* Individual Layer Checkboxes */}
                <div className="mt-3 divide-y divide-[#E2DCD3] rounded-xl border border-[#DDD4C8]">
                  {layerItems
                    .filter((item) => item.showOnSlide)
                    .map((item) => {
                      const active = visibility[item.key];
                      return (
                        <div
                          key={item.key}
                          className="flex items-center justify-between px-3.5 py-2.5"
                        >
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => toggleVis(item.key)}
                              className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                                active
                                  ? 'bg-[#174C3C] text-white'
                                  : 'bg-[#E5DFD6] text-[#897B6D] hover:bg-[#E1DAD0]'
                              }`}
                              aria-label={active ? `مخفی کردن ${item.label}` : `نمایش ${item.label}`}
                            >
                              {active ? (
                                <Eye className="h-4 w-4" />
                              ) : (
                                <EyeOff className="h-4 w-4" />
                              )}
                            </button>
                            <span
                              className={`text-xs font-semibold ${
                                active ? 'text-[#49382F]' : 'text-[#897B6D] line-through'
                              }`}
                            >
                              {item.label}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleVis(item.key)}
                            className="text-[11px] font-medium text-[#73685E] hover:text-[#49382F] whitespace-nowrap"
                          >
                            {active ? 'روشن' : 'خاموش'}
                          </button>
                        </div>
                      );
                    })}
                </div>
                {/* Decorative Stickers Individual Editable Layers */}
                <div className="mt-5 border-t border-[#DDD4C8] pt-5">
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-bold text-[#49382F]">
                        لایه‌های عناصر بصری و المان‌های شیرینی و نان
                      </h3>
                      <p className="mt-0.5 text-[11px] text-[#73685E]">
                        هر استیکر به‌صورت یک لایه مجزا روی استوری و فایل لایه‌باز ذخیره می‌شود
                      </p>
                    </div>
                  </div>

                  <div className="divide-y divide-[#E2DCD3] rounded-xl border border-[#DDD4C8]">
                    {STICKER_CATALOG.map((meta) => {
                      const existing = stickers.find((s) => s.kind === meta.kind);
                      const isEnabled = Boolean(existing?.enabled);
                      const isExpanded = isEnabled && expandedStickerKind === meta.kind;
                      const slideScopeText = !existing
                        ? 'اضافه‌نشده'
                        : existing.slides === 'all'
                        ? 'همه اسلایدها'
                        : `اسلاید ${toPersianDigits(existing.slides)}`;

                      return (
                        <div key={meta.kind} className="px-3.5 py-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2.5">
                              <button
                                type="button"
                                onClick={() => handleToggleLayerSticker(meta.kind)}
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                                  isEnabled
                                    ? 'bg-emerald-800 text-white'
                                    : 'bg-[#E5DFD6] text-[#897B6D] hover:bg-[#E1DAD0]'
                                }`}
                                aria-label={
                                  isEnabled
                                    ? `مخفی کردن ${meta.label}`
                                    : `فعال کردن ${meta.label}`
                                }
                              >
                                {isEnabled ? (
                                  <Eye className="h-4 w-4" />
                                ) : (
                                  <EyeOff className="h-4 w-4" />
                                )}
                              </button>

                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
                                <StickerGraphic
                                  kind={meta.kind}
                                  size={30}
                                  className={`shrink-0 transition-opacity ${
                                    isEnabled ? 'opacity-100' : 'opacity-45'
                                  }`}
                                />
                              </div>

                              <div className="min-w-0">
                                <span
                                  className={`block truncate text-xs font-semibold ${
                                    isEnabled
                                      ? 'text-[#49382F]'
                                      : 'text-[#897B6D]'
                                  }`}
                                >
                                  {meta.label}
                                </span>
                                <span className="text-[10.5px] text-[#73685E]">
                                  {meta.groupLabel} · {slideScopeText}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {isEnabled && existing ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedStickerKind((cur) =>
                                      cur === meta.kind ? null : meta.kind
                                    )
                                  }
                                  className="h-7 rounded-md border border-[#DDD4C8] bg-white px-2.5 text-[11px] font-semibold text-[#49382F] hover:border-[#174C3C] whitespace-nowrap"
                                >
                                  {isExpanded ? 'بستن تنظیمات' : 'چیدمان'}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleToggleLayerSticker(meta.kind)}
                                  className="text-[11px] font-semibold text-emerald-800 hover:text-emerald-950 whitespace-nowrap"
                                >
                                  افزودن به اسلاید {toPersianDigits(activeSlide)}
                                </button>
                              )}
                            </div>
                          </div>

                          {isExpanded && existing && (
                            <div className="mt-3 space-y-3 rounded-lg border border-[#E2DCD3] bg-[#F7F4EF] p-3">
                              <div className="grid grid-cols-4 gap-1 rounded-lg bg-[#E1DAD0] p-0.5">
                                {(
                                  [
                                    { id: 'all', label: 'همه' },
                                    { id: 1, label: 'اسلاید ۱' },
                                    { id: 2, label: 'اسلاید ۲' },
                                    { id: 3, label: 'اسلاید ۳' },
                                  ] as Array<{ id: StickerSlideScope; label: string }>
                                ).map((opt) => (
                                  <button
                                    key={String(opt.id)}
                                    type="button"
                                    onClick={() =>
                                      handleUpdateLayerSticker(meta.kind, {
                                        slides: opt.id,
                                      })
                                    }
                                    className={`h-7 rounded-md text-[10.5px] font-semibold transition-colors whitespace-nowrap ${
                                      existing.slides === opt.id
                                        ? 'bg-white text-[#49382F] shadow-xs'
                                        : 'text-[#73685E] hover:text-[#49382F]'
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                ))}
                              </div>

                              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                <div>
                                  <div className="mb-1 flex items-center justify-between text-[10.5px] text-[#73685E]">
                                    <span>اندازه</span>
                                    <span className="tabular-fa font-semibold text-[#49382F]">
                                      {toPersianDigits(Math.round(existing.scale * 100))}٪
                                    </span>
                                  </div>
                                  <input
                                    type="range"
                                    min={0.55}
                                    max={1.7}
                                    step={0.05}
                                    value={existing.scale}
                                    onChange={(e) =>
                                      handleUpdateLayerSticker(meta.kind, {
                                        scale: Number(e.target.value),
                                      })
                                    }
                                    className="h-1.5 w-full cursor-pointer accent-[#174C3C]"
                                  />
                                </div>

                                <div>
                                  <div className="mb-1 flex items-center justify-between text-[10.5px] text-[#73685E]">
                                    <span>چرخش</span>
                                    <span className="tabular-fa font-semibold text-[#49382F]">
                                      {toPersianDigits(existing.rotation)}°
                                    </span>
                                  </div>
                                  <input
                                    type="range"
                                    min={-45}
                                    max={45}
                                    step={1}
                                    value={existing.rotation}
                                    onChange={(e) =>
                                      handleUpdateLayerSticker(meta.kind, {
                                        rotation: Number(e.target.value),
                                      })
                                    }
                                    className="h-1.5 w-full cursor-pointer accent-[#174C3C]"
                                  />
                                </div>

                                <div>
                                  <div className="mb-1 flex items-center justify-between text-[10.5px] text-[#73685E]">
                                    <span>شفافیت</span>
                                    <span className="tabular-fa font-semibold text-[#49382F]">
                                      {toPersianDigits(existing.opacity)}٪
                                    </span>
                                  </div>
                                  <input
                                    type="range"
                                    min={25}
                                    max={100}
                                    step={1}
                                    value={existing.opacity}
                                    onChange={(e) =>
                                      handleUpdateLayerSticker(meta.kind, {
                                        opacity: Number(e.target.value),
                                      })
                                    }
                                    className="h-1.5 w-full cursor-pointer accent-[#174C3C]"
                                  />
                                </div>

                                <div>
                                  <div className="mb-1 flex items-center justify-between text-[10.5px] text-[#73685E]">
                                    <span>چپ و راست</span>
                                    <span className="tabular-fa font-semibold text-[#49382F]">
                                      {toPersianDigits(existing.x)}٪
                                    </span>
                                  </div>
                                  <input
                                    type="range"
                                    min={8}
                                    max={92}
                                    step={1}
                                    value={existing.x}
                                    onChange={(e) =>
                                      handleUpdateLayerSticker(meta.kind, {
                                        x: Number(e.target.value),
                                      })
                                    }
                                    className="h-1.5 w-full cursor-pointer accent-[#174C3C]"
                                  />
                                </div>

                                <div>
                                  <div className="mb-1 flex items-center justify-between text-[10.5px] text-[#73685E]">
                                    <span>بالا و پایین</span>
                                    <span className="tabular-fa font-semibold text-[#49382F]">
                                      {toPersianDigits(existing.y)}٪
                                    </span>
                                  </div>
                                  <input
                                    type="range"
                                    min={8}
                                    max={92}
                                    step={1}
                                    value={existing.y}
                                    onChange={(e) =>
                                      handleUpdateLayerSticker(meta.kind, {
                                        y: Number(e.target.value),
                                      })
                                    }
                                    className="h-1.5 w-full cursor-pointer accent-[#174C3C]"
                                  />
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Per-Slide Advanced Photo Controls */}
              <div className="border-t border-[#DDD4C8] pt-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Sliders className="h-4 w-4 text-[#49382F]" />
                    <h3 className="text-xs font-bold text-[#49382F]">
                      تنظیمات پیشرفته عکس (مخصوص اسلاید {toPersianDigits(activeSlide)})
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f && f.type.startsWith('image/')) {
                          onImageFileSelected(f);
                        }
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex h-8 items-center gap-1.5 rounded-md border border-[#DDD4C8] bg-white px-2.5 text-[11px] font-semibold text-[#49382F] hover:bg-[#F7F4EF] whitespace-nowrap"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      تعویض عکس
                    </button>
                    <button
                      type="button"
                      onClick={resetSlideTransform}
                      className="flex h-8 items-center gap-1 rounded-md px-2 text-[11px] font-medium text-[#73685E] hover:bg-[#E5DFD6] hover:text-[#49382F] whitespace-nowrap"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      بازنشانی
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <div className="mb-1 flex items-center justify-between text-[11px] text-[#73685E]">
                      <span>بزرگ‌نمایی</span>
                      <span className="tabular-fa font-semibold text-[#49382F]">
                        {toPersianDigits(Math.round(currentTransform.zoom * 100))}٪
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={2}
                      step={0.05}
                      value={currentTransform.zoom}
                      onChange={(e) =>
                        updateSlideTransform({ zoom: Number(e.target.value) })
                      }
                      className="h-1.5 w-full cursor-pointer accent-[#174C3C]"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-[11px] text-[#73685E]">
                      <span>گردی گوشه‌های عکس</span>
                      <span className="tabular-fa font-semibold text-[#49382F]">
                        {toPersianDigits(currentTransform.radius)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={32}
                      step={1}
                      value={currentTransform.radius}
                      onChange={(e) =>
                        updateSlideTransform({ radius: Number(e.target.value) })
                      }
                      className="h-1.5 w-full cursor-pointer accent-[#174C3C]"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-[11px] text-[#73685E]">
                      <span>جابه‌جایی چپ و راست</span>
                      <span className="tabular-fa font-semibold text-[#49382F]">
                        {toPersianDigits(currentTransform.offsetX)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-40}
                      max={40}
                      step={1}
                      value={currentTransform.offsetX}
                      onChange={(e) =>
                        updateSlideTransform({ offsetX: Number(e.target.value) })
                      }
                      className="h-1.5 w-full cursor-pointer accent-[#174C3C]"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-[11px] text-[#73685E]">
                      <span>جابه‌جایی بالا و پایین</span>
                      <span className="tabular-fa font-semibold text-[#49382F]">
                        {toPersianDigits(currentTransform.offsetY)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-40}
                      max={40}
                      step={1}
                      value={currentTransform.offsetY}
                      onChange={(e) =>
                        updateSlideTransform({ offsetY: Number(e.target.value) })
                      }
                      className="h-1.5 w-full cursor-pointer accent-[#174C3C]"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-[11px] text-[#73685E]">
                      <span>روشنایی تصویر</span>
                      <span className="tabular-fa font-semibold text-[#49382F]">
                        {toPersianDigits(currentTransform.brightness)}٪
                      </span>
                    </div>
                    <input
                      type="range"
                      min={70}
                      max={135}
                      step={1}
                      value={currentTransform.brightness}
                      onChange={(e) =>
                        updateSlideTransform({ brightness: Number(e.target.value) })
                      }
                      className="h-1.5 w-full cursor-pointer accent-[#174C3C]"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-[11px] text-[#73685E]">
                      <span>کنتراست تصویر</span>
                      <span className="tabular-fa font-semibold text-[#49382F]">
                        {toPersianDigits(currentTransform.contrast)}٪
                      </span>
                    </div>
                    <input
                      type="range"
                      min={75}
                      max={135}
                      step={1}
                      value={currentTransform.contrast}
                      onChange={(e) =>
                        updateSlideTransform({ contrast: Number(e.target.value) })
                      }
                      className="h-1.5 w-full cursor-pointer accent-[#174C3C]"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
            MODE 2: AI LAYERED GRAPHICS GENERATOR (Nano Banana 3)
           ============================================================ */}
        {activeMode === 'ai' && (
          <div className="grid flex-1 grid-cols-1 overflow-y-auto md:grid-cols-12">
            <div className="flex flex-col items-center justify-center gap-4 border-b border-[#DDD4C8] bg-[#F2EFEA] p-6 md:col-span-5 md:border-b-0 md:border-l">
              <div className="aspect-[9/16] w-full max-w-[260px] overflow-hidden rounded-[18px] bg-white shadow-md ring-1 ring-black/10">
                {aiSvgMarkup ? (
                  <div ref={aiContainerRef} className="h-full w-full" />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center text-[#73685E]">
                    <ImageIcon className="h-8 w-8 opacity-40" />
                    <p className="text-xs leading-6">
                      شرح طرح مورد نظرتان را بنویسید و روی «ساخت طرح لایه‌ای» بزنید تا گرافیک
                      چندلایه قابل ویرایش اینجا نمایش داده شود.
                    </p>
                  </div>
                )}
              </div>

              {aiSvgMarkup && (
                <button
                  type="button"
                  onClick={handleDownloadAiFile}
                  className="flex h-9 items-center gap-1.5 rounded-lg bg-[#174C3C] px-4 text-xs font-semibold text-white hover:bg-[#113B2E] whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  دانلود طرح لایه‌ای
                </button>
              )}
            </div>

            <div className="flex flex-col gap-5 overflow-y-auto p-6 md:col-span-7">
              <div className="rounded-xl border border-[#DDD4C8] bg-[#F7F4EF] p-4">
                <h3 className="mb-2 text-xs font-bold text-[#49382F]">
                  ساخت پوستر لایه‌ای جدید با هوش مصنوعی
                </h3>
                <textarea
                  rows={3}
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="مثلاً: پس‌زمینه مینیمال با المان‌های شیرینی و قاب طلایی برای معرفی کیک..."
                  className="w-full resize-none rounded-lg border border-[#DDD4C8] bg-white px-3 py-2 text-xs leading-6 text-[#49382F] outline-none focus:border-[#174C3C]"
                />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <label className="flex cursor-pointer items-center gap-2 text-[11px] font-medium text-[#73685E]">
                    <input
                      type="checkbox"
                      checked={includeProductPhoto}
                      onChange={(e) => setIncludeProductPhoto(e.target.checked)}
                      className="h-3.5 w-3.5 accent-[#174C3C]"
                    />
                    الهام گرفتن از عکس محصول فعلی
                  </label>

                  <button
                    type="button"
                    onClick={handleGenerateAiLayers}
                    disabled={isGenerating || !aiPrompt.trim()}
                    className="flex h-9 items-center gap-1.5 rounded-lg bg-[#174C3C] px-4 text-xs font-semibold text-white hover:bg-[#113B2E] disabled:opacity-50 whitespace-nowrap"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        در حال ساخت...
                      </>
                    ) : (
                      'ساخت طرح لایه‌ای'
                    )}
                  </button>
                </div>

                {errorMessage && (
                  <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] leading-5 text-red-700">
                    {errorMessage}
                  </p>
                )}
              </div>

              {aiLayers.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center gap-1.5">
                    <Palette className="h-4 w-4 text-[#49382F]" />
                    <h4 className="text-xs font-bold text-[#49382F]">
                      لایه‌های تولیدشده ({toPersianDigits(aiLayers.length)})
                    </h4>
                  </div>
                  <div className="divide-y divide-[#E2DCD3] rounded-xl border border-[#DDD4C8]">
                    {aiLayers.map((layer) => (
                      <div
                        key={`${layer.id}-${layer.index}`}
                        className="flex items-center justify-between gap-2 px-3 py-2"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              mutateAiSvg((svg) => {
                                const g = Array.from(svg.children).filter(
                                  (n) => n.tagName.toLowerCase() === 'g'
                                )[layer.index];
                                if (!g) return;
                                if (g.getAttribute('display') === 'none') {
                                  g.removeAttribute('display');
                                } else {
                                  g.setAttribute('display', 'none');
                                }
                              })
                            }
                            className="flex h-7 w-7 items-center justify-center rounded text-[#73685E] hover:bg-[#E5DFD6]"
                          >
                            {layer.visible ? (
                              <Eye className="h-4 w-4" />
                            ) : (
                              <EyeOff className="h-4 w-4 opacity-40" />
                            )}
                          </button>
                          <span className="truncate text-xs font-semibold text-[#49382F]">
                            {layer.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="color"
                            value={layer.fillColor}
                            onChange={(e) =>
                              mutateAiSvg((svg) => {
                                const g = Array.from(svg.children).filter(
                                  (n) => n.tagName.toLowerCase() === 'g'
                                )[layer.index];
                                g?.querySelectorAll(
                                  'rect, path, circle, ellipse, polygon'
                                ).forEach((sh) => {
                                  if (sh.getAttribute('fill') && sh.getAttribute('fill') !== 'none') {
                                    sh.setAttribute('fill', e.target.value);
                                  }
                                });
                              })
                            }
                            className="h-7 w-7 cursor-pointer rounded border border-[#DDD4C8]"
                          />
                          <button
                            type="button"
                            disabled={layer.index === 0}
                            onClick={() =>
                              mutateAiSvg((svg) => {
                                const gs = Array.from(svg.children).filter(
                                  (n) => n.tagName.toLowerCase() === 'g'
                                );
                                if (layer.index > 0) {
                                  svg.insertBefore(gs[layer.index], gs[layer.index - 1]);
                                }
                              })
                            }
                            className="flex h-7 w-7 items-center justify-center rounded border border-[#DDD4C8] text-[#73685E] disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={layer.index === aiLayers.length - 1}
                            onClick={() =>
                              mutateAiSvg((svg) => {
                                const gs = Array.from(svg.children).filter(
                                  (n) => n.tagName.toLowerCase() === 'g'
                                );
                                if (layer.index < gs.length - 1) {
                                  svg.insertBefore(gs[layer.index + 1], gs[layer.index]);
                                }
                              })
                            }
                            className="flex h-7 w-7 items-center justify-center rounded border border-[#DDD4C8] text-[#73685E] disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {aiTextNodes.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center gap-1.5">
                    <TypeIcon className="h-4 w-4 text-[#49382F]" />
                    <h4 className="text-xs font-bold text-[#49382F]">ویرایش متن‌ها</h4>
                  </div>
                  <div className="space-y-2">
                    {aiTextNodes.map((node) => (
                      <div key={node.index} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={node.text}
                          onChange={(e) =>
                            mutateAiSvg((svg) => {
                              const t = Array.from(svg.querySelectorAll('text'))[node.index];
                              if (t) t.textContent = e.target.value;
                            })
                          }
                          className="h-9 flex-1 rounded-lg border border-[#DDD4C8] px-3 text-xs"
                        />
                        <input
                          type="color"
                          value={node.fillColor}
                          onChange={(e) =>
                            mutateAiSvg((svg) => {
                              const t = Array.from(svg.querySelectorAll('text'))[node.index];
                              if (t) t.setAttribute('fill', e.target.value);
                            })
                          }
                          className="h-9 w-9 cursor-pointer rounded-lg border border-[#DDD4C8]"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
