import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Download,
  Frame,
  Palette,
  Plus,
  RefreshCw,
  RotateCcw,
  Sliders,
  Sun,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import {
  ColorMood,
  ComputedStoryPalette,
  DecorativeStickerItem,
  ExtractedPalette,
  GlowPosition,
  GradientType,
  LightDirection,
  PhotoBorderStyle,
  PhotoShape,
  SlideGradientConfig,
  SlideImageTransform,
  StickerKind,
  StickerSlideScope,
  StoryFrameStyle,
  StoryProduct,
} from '../types/story';
import {
  DEFAULT_SLIDE_TRANSFORM,
  PHOTO_LIGHTING_PRESETS,
  getSlideImageUrl,
  resolveSlideTransform,
} from '../data/presets';
import {
  DEFAULT_SLIDE_GRADIENT,
  buildCssGradient,
  getSlideTheme,
  mixHexColors,
} from '../utils/colorExtractor';
import { toPersianDigits } from '../utils/persian';
import {
  STICKER_CATALOG,
  createStickerFromKind,
  getStickerMeta,
} from '../utils/stickerVectors';
import { VectorizeStyle, vectorizeImageToSvg } from '../utils/imageVectorizer';
import { EmeraldGem, getBrandEmblemAssetUrl } from './EmeraldGem';
import { StickerGraphic } from './DecorativeStickers';
import { ResponsiveSlideFrame } from './ResponsiveSlideFrame';

interface GradientPresetRecipe {
  id: string;
  label: string;
  type: GradientType;
  angle: number;
  startColor: string;
  midColor: string;
  useMidColor: boolean;
  endColor: string;
  midpoint: number;
}

const GRADIENT_RECIPES: GradientPresetRecipe[] = [
  {
    id: 'yas-berry-rose',
    label: 'رز و زرشکی یاس',
    type: 'radial',
    angle: 155,
    startColor: '#8C2D52',
    midColor: '#681D3B',
    useMidColor: true,
    endColor: '#3B0E20',
    midpoint: 52,
  },
  {
    id: 'royal-gold',
    label: 'طلایی کلاسیک',
    type: 'linear',
    angle: 145,
    startColor: '#C48F36',
    midColor: '#8C5E18',
    useMidColor: true,
    endColor: '#472B08',
    midpoint: 52,
  },
  {
    id: 'blush-rose-gold',
    label: 'رزگلد لطیف',
    type: 'linear',
    angle: 150,
    startColor: '#F7DCE5',
    midColor: '#EAB6C8',
    useMidColor: true,
    endColor: '#C97A97',
    midpoint: 50,
  },
  {
    id: 'vanilla-gold',
    label: 'کرم وانیلی',
    type: 'linear',
    angle: 150,
    startColor: '#FFFDF8',
    midColor: '#F5E8D6',
    useMidColor: true,
    endColor: '#DFC49D',
    midpoint: 55,
  },
  {
    id: 'chocolate-caramel',
    label: 'شکلات و کارامل',
    type: 'linear',
    angle: 160,
    startColor: '#8B552B',
    midColor: '#563018',
    useMidColor: true,
    endColor: '#261309',
    midpoint: 48,
  },
  {
    id: 'pearl-white',
    label: 'سفید مرواریدی',
    type: 'linear',
    angle: 180,
    startColor: '#FFFFFF',
    midColor: '#FAF4EC',
    useMidColor: false,
    endColor: '#EADCD1',
    midpoint: 55,
  },
];

interface ImageSettingsViewProps {
  product: StoryProduct;
  onChange: (updater: (prev: StoryProduct) => StoryProduct) => void;
  palette: ComputedStoryPalette;
  extractedPalette: ExtractedPalette;
  isExtractingColor: boolean;
  onImageFileSelected: (file: File, targetSlide?: 'all' | 1 | 2 | 3) => void;
  onClearSlideImage: (slideNum: 1 | 2 | 3) => void;
  onSyncSlideImageToAll: (slideNum: 1 | 2 | 3) => void;
  onReExtractColor: () => void;
  onDownloadSlide: (slideNum: 1 | 2 | 3) => void;
  downloadingTarget: null | 'all' | 1 | 2 | 3;
  onNotify?: (message: string) => void;
}

const STUDIO_LIGHT_SWATCHES = [
  { label: 'گرم آفتابی', hex: '#FFF4DC' },
  { label: 'سفید خالص', hex: '#FFFFFF' },
  { label: 'طلایی کهربایی', hex: '#FFD28A' },
  { label: 'رزگلد لطیف', hex: '#FDE2E4' },
];

const LIGHT_DIRECTIONS: Array<{ id: LightDirection; label: string }> = [
  { id: 'top-right', label: 'بالا راست' },
  { id: 'top-center', label: 'بالا وسط' },
  { id: 'top-left', label: 'بالا چپ' },
  { id: 'center', label: 'مرکز' },
  { id: 'bottom', label: 'پایین' },
];

const GLOW_POSITIONS: Array<{ id: GlowPosition; label: string }> = [
  { id: 'top-right', label: 'بالا راست' },
  { id: 'top-left', label: 'بالا چپ' },
  { id: 'center', label: 'مرکز' },
  { id: 'bottom', label: 'پایین' },
];

const STORY_FRAME_OPTIONS: Array<{ id: StoryFrameStyle; label: string }> = [
  { id: 'single', label: 'قاب ساده' },
  { id: 'double', label: 'قاب دوتایی' },
  { id: 'bold', label: 'قاب ضخیم' },
  { id: 'dashed', label: 'خط‌چین' },
  { id: 'none', label: 'بدون قاب' },
];

const PHOTO_SHAPE_OPTIONS: Array<{ id: PhotoShape; label: string }> = [
  { id: 'auto', label: 'کامل' },
  { id: 'square', label: 'مربع ۱:۱' },
  { id: 'rectangle', label: 'مستطیل ۴:۳' },
  { id: 'portrait', label: 'عمودی ۳:۴' },
  { id: 'arch', label: 'طاقی' },
  { id: 'circle', label: 'دایره' },
];

const PHOTO_BORDER_OPTIONS: Array<{ id: PhotoBorderStyle; label: string }> = [
  { id: 'thin', label: 'حاشیه نازک' },
  { id: 'double', label: 'سفید دوقاب' },
  { id: 'thick', label: 'کادر ضخیم' },
  { id: 'none', label: 'بدون کادر' },
];

export const ImageSettingsView: React.FC<ImageSettingsViewProps> = ({
  product,
  onChange,
  palette,
  extractedPalette,
  isExtractingColor,
  onImageFileSelected,
  onClearSlideImage,
  onSyncSlideImageToAll,
  onReExtractColor,
  onDownloadSlide,
  downloadingTarget,
  onNotify,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoFileInputRef = useRef<HTMLInputElement>(null);
  const uploadTargetRef = useRef<'all' | 1 | 2 | 3>('all');
  const [isDragging, setIsDragging] = useState(false);
  const [framingSlide, setFramingSlide] = useState<1 | 2 | 3>(1);
  const [gradientSlide, setGradientSlide] = useState<1 | 2 | 3>(1);
  const [previewMode, setPreviewMode] = useState<1 | 2 | 3 | 'all'>(1);
  const [selectedStickerKind, setSelectedStickerKind] =
    useState<StickerKind>('yas-logo');
  const [isMobileView, setIsMobileView] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [lightingApplied, setLightingApplied] = useState(false);
  const [frameApplied, setFrameApplied] = useState(false);
  const [gradientApplied, setGradientApplied] = useState(false);

  // Image-to-Vector (SVG) Studio state
  const [vectorSource, setVectorSource] = useState<'logo' | 'photo'>('logo');
  const [vectorStyle, setVectorStyle] = useState<VectorizeStyle>('color');
  const [vectorRemoveBackdrop, setVectorRemoveBackdrop] = useState(true);
  const [vectorPreviewSvg, setVectorPreviewSvg] = useState<string>(
    product.brandLogoVectorSvg ?? ''
  );
  const [isVectorizing, setIsVectorizing] = useState(false);
  const [vectorError, setVectorError] = useState<string | null>(null);

  useEffect(() => {
    const onResize = () => {
      setIsMobileView(window.innerWidth < 768);
    };
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const updateField = <K extends keyof StoryProduct>(
    field: K,
    value: StoryProduct[K]
  ) => {
    onChange((prev) => ({ ...prev, [field]: value }));
  };

  const updateSlideTransform = (
    slideNum: 1 | 2 | 3,
    patch: Partial<SlideImageTransform>
  ) => {
    onChange((prev) => ({
      ...prev,
      slideTransforms: {
        ...prev.slideTransforms,
        [slideNum]: {
          ...resolveSlideTransform(prev.slideTransforms?.[slideNum]),
          ...patch,
        },
      },
    }));
  };

  const applyFrameToAllSlides = () => {
    const src = resolveSlideTransform(product.slideTransforms?.[framingSlide]);
    const shapePatch: Partial<SlideImageTransform> = {
      photoShape: src.photoShape ?? 'auto',
      photoBorder: src.photoBorder ?? 'thin',
      fullFrame: Boolean(src.fullFrame),
    };
    onChange((prev) => ({
      ...prev,
      slideTransforms: {
        1: { ...resolveSlideTransform(prev.slideTransforms?.[1]), ...shapePatch },
        2: { ...resolveSlideTransform(prev.slideTransforms?.[2]), ...shapePatch },
        3: { ...resolveSlideTransform(prev.slideTransforms?.[3]), ...shapePatch },
      },
    }));
    setFrameApplied(true);
    window.setTimeout(() => setFrameApplied(false), 2200);
    onNotify?.('شکل کادر و حاشیه تصویر روی هر ۳ اسلاید اعمال شد');
  };

  const applyLightingToAllSlides = () => {
    const src = resolveSlideTransform(product.slideTransforms?.[framingSlide]);
    const lightingPatch: Partial<SlideImageTransform> = {
      brightness: src.brightness,
      contrast: src.contrast,
      saturation: src.saturation,
      warmth: src.warmth,
      vignette: src.vignette,
      lightIntensity: src.lightIntensity,
      lightAngle: src.lightAngle,
      lightColor: src.lightColor,
      shadowBlur: src.shadowBlur,
      shadowOpacity: src.shadowOpacity,
      shadowColor: src.shadowColor,
      shadowOffsetY: src.shadowOffsetY,
    };
    onChange((prev) => ({
      ...prev,
      slideTransforms: {
        1: { ...resolveSlideTransform(prev.slideTransforms?.[1]), ...lightingPatch },
        2: { ...resolveSlideTransform(prev.slideTransforms?.[2]), ...lightingPatch },
        3: { ...resolveSlideTransform(prev.slideTransforms?.[3]), ...lightingPatch },
      },
    }));
    setLightingApplied(true);
    window.setTimeout(() => setLightingApplied(false), 2200);
    onNotify?.('نورپردازی و سایه عکس روی هر ۳ اسلاید اعمال شد');
  };

  const resetSlideTransform = (slideNum: 1 | 2 | 3) => {
    updateSlideTransform(slideNum, { ...DEFAULT_SLIDE_TRANSFORM });
  };

  const triggerUploadFor = (target: 'all' | 1 | 2 | 3) => {
    uploadTargetRef.current = target;
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onImageFileSelected(file, uploadTargetRef.current);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onImageFileSelected(file, framingSlide);
    }
  };

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;

    const reader = new FileReader();
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawDataUrl) return;
      const img = new Image();
      img.onload = () => {
        const maxSide = 380;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height, 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          onChange((prev) => ({ ...prev, brandLogoUrl: rawDataUrl }));
          onNotify?.('لوگوی اختصاصی شما با موفقیت جایگزین شد');
          return;
        }
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const compressedPng = canvas.toDataURL('image/png');
        onChange((prev) => ({
          ...prev,
          brandLogoUrl: compressedPng,
        }));
        onNotify?.('لوگوی اختصاصی شما روی نرم‌افزار و استوری‌ها اعمال شد');
      };
      img.onerror = () => {
        onChange((prev) => ({ ...prev, brandLogoUrl: rawDataUrl }));
        onNotify?.('لوگوی اختصاصی شما اعمال شد');
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleResetLogo = () => {
    onChange((prev) => ({
      ...prev,
      brandLogoUrl: undefined,
      brandLogoVectorSvg: undefined,
    }));
    setVectorPreviewSvg('');
    onNotify?.('آرم رسمی شیرینی یاس بازگردانی شد');
  };

  const handleVectorize = async () => {
    if (isVectorizing) return;
    setVectorError(null);
    const activeSlideImg = getSlideImageUrl(product, framingSlide);
    const targetSrc =
      vectorSource === 'photo' && activeSlideImg
        ? activeSlideImg
        : getBrandEmblemAssetUrl(product.brandLogoUrl);

    if (!targetSrc) {
      setVectorError('ابتدا یک تصویر برای تبدیل به وکتور انتخاب کنید.');
      return;
    }

    setIsVectorizing(true);
    try {
      const svg = await vectorizeImageToSvg(
        targetSrc,
        vectorStyle,
        vectorRemoveBackdrop
      );
      setVectorPreviewSvg(svg);
      onNotify?.('تبدیل به وکتور (SVG) با موفقیت انجام شد');
    } catch {
      setVectorError('تبدیل این تصویر به وکتور انجام نشد. لطفاً تصویر دیگری امتحان کنید.');
    } finally {
      setIsVectorizing(false);
    }
  };

  const handleApplyVectorToStickers = () => {
    const svgToApply = vectorPreviewSvg.trim();
    if (!svgToApply) return;
    onChange((prev) => {
      const existingList = prev.stickers ?? [];
      const hasVec = existingList.some((s) => s.kind === 'yas-logo-vector');
      const nextStickers = hasVec
        ? existingList.map((s) =>
            s.kind === 'yas-logo-vector' ? { ...s, enabled: true } : s
          )
        : [...existingList, createStickerFromKind('yas-logo-vector')];
      return {
        ...prev,
        brandLogoVectorSvg: svgToApply,
        stickers: nextStickers,
      };
    });
    setSelectedStickerKind('yas-logo-vector');
    onNotify?.('وکتور جدید در «عناصر بصری» ذخیره و روی استوری فعال شد');
  };

  const handleResetCustomVector = () => {
    onChange((prev) => ({ ...prev, brandLogoVectorSvg: undefined }));
    setVectorPreviewSvg('');
    onNotify?.('وکتور پیش‌فرض آرم یاس بازگردانی شد');
  };

  const handleDownloadVectorSvg = () => {
    const svg = vectorPreviewSvg.trim();
    if (!svg) return;
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'yas-patisserie-vector.svg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const stickers = product.stickers ?? [];

  const handleToggleStickerKind = (kind: StickerKind) => {
    const existing = stickers.find((s) => s.kind === kind);
    if (existing && existing.enabled) {
      if (selectedStickerKind === kind) {
        onChange((prev) => ({
          ...prev,
          stickers: (prev.stickers ?? []).map((s) =>
            s.kind === kind ? { ...s, enabled: false } : s
          ),
        }));
      } else {
        setSelectedStickerKind(kind);
      }
      return;
    }

    if (existing) {
      onChange((prev) => ({
        ...prev,
        stickers: (prev.stickers ?? []).map((s) =>
          s.kind === kind ? { ...s, enabled: true } : s
        ),
      }));
    } else {
      onChange((prev) => ({
        ...prev,
        stickers: [...(prev.stickers ?? []), createStickerFromKind(kind)],
      }));
    }
    setSelectedStickerKind(kind);
  };

  const handleUpdateSticker = (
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

  const handleClearAllStickers = () => {
    onChange((prev) => ({
      ...prev,
      stickers: (prev.stickers ?? []).map((s) => ({ ...s, enabled: false })),
    }));
  };

  const activeStickerCount = stickers.filter((s) => s.enabled).length;
  const selectedSticker =
    stickers.find((s) => s.kind === selectedStickerKind && s.enabled) ??
    stickers.find((s) => s.enabled) ??
    null;

  const currentTransform = resolveSlideTransform(
    product.slideTransforms?.[framingSlide]
  );

  const moods: Array<{ id: ColorMood; label: string }> = [
    { id: 'contrast', label: 'متنوع و متضاد' },
    { id: 'soft', label: 'روشن و تیره' },
    { id: 'deep', label: 'عمیق و مجلسی' },
  ];

  const handleSelectFramingSlide = (slideNum: 1 | 2 | 3) => {
    setFramingSlide(slideNum);
    if (previewMode !== 'all') {
      setPreviewMode(slideNum);
    }
  };

  const handleSelectGradientSlide = (slideNum: 1 | 2 | 3) => {
    setGradientSlide(slideNum);
    if (previewMode !== 'all') {
      setPreviewMode(slideNum);
    }
  };

  const currentSlideTheme = getSlideTheme(palette, gradientSlide);
  const currentGradient: SlideGradientConfig =
    product.slideGradients?.[gradientSlide] ?? DEFAULT_SLIDE_GRADIENT;

  const updateSlideGradient = (
    slideNum: 1 | 2 | 3,
    patch: Partial<SlideGradientConfig>
  ) => {
    onChange((prev) => {
      const existing = prev.slideGradients?.[slideNum] ?? DEFAULT_SLIDE_GRADIENT;
      const baseTheme = getSlideTheme(palette, slideNum);
      const seededBase: SlideGradientConfig = existing.enabled
        ? existing
        : {
            ...existing,
            startColor: baseTheme.bgStart,
            midColor:
              baseTheme.bgMid ??
              mixHexColors(baseTheme.bgStart, baseTheme.bgEnd, 0.5),
            endColor: baseTheme.bgEnd,
            angle: baseTheme.gradientAngle,
            type: baseTheme.gradientType,
            midpoint: baseTheme.gradientMidpoint,
            softGlow: baseTheme.softGlow,
            glowColor: baseTheme.glowColor,
            glowIntensity: baseTheme.glowIntensity,
            glowPosition: baseTheme.glowPosition,
            bgVignette: baseTheme.bgVignette,
          };

      return {
        ...prev,
        slideGradients: {
          1: prev.slideGradients?.[1] ?? { ...DEFAULT_SLIDE_GRADIENT },
          2: prev.slideGradients?.[2] ?? { ...DEFAULT_SLIDE_GRADIENT },
          3: prev.slideGradients?.[3] ?? { ...DEFAULT_SLIDE_GRADIENT },
          [slideNum]: {
            ...seededBase,
            ...patch,
          },
        },
      };
    });
  };

  const applyCurrentGradientToAll = () => {
    const activeTheme = getSlideTheme(palette, gradientSlide);
    const snapshot: SlideGradientConfig = {
      ...currentGradient,
      enabled: true,
      startColor: currentGradient.enabled
        ? currentGradient.startColor
        : activeTheme.bgStart,
      midColor: currentGradient.enabled
        ? currentGradient.midColor
        : activeTheme.bgMid ??
          mixHexColors(activeTheme.bgStart, activeTheme.bgEnd, 0.5),
      endColor: currentGradient.enabled
        ? currentGradient.endColor
        : activeTheme.bgEnd,
    };
    onChange((prev) => ({
      ...prev,
      slideGradients: {
        1: { ...snapshot },
        2: { ...snapshot },
        3: { ...snapshot },
      },
    }));
    setGradientApplied(true);
    window.setTimeout(() => setGradientApplied(false), 2200);
    onNotify?.('گرادینت و نور پس‌زمینه روی هر ۳ اسلاید اعمال شد');
  };

  const resetSlideGradientToAuto = (slideNum: 1 | 2 | 3) => {
    onChange((prev) => ({
      ...prev,
      slideGradients: {
        1: prev.slideGradients?.[1] ?? { ...DEFAULT_SLIDE_GRADIENT },
        2: prev.slideGradients?.[2] ?? { ...DEFAULT_SLIDE_GRADIENT },
        3: prev.slideGradients?.[3] ?? { ...DEFAULT_SLIDE_GRADIENT },
        [slideNum]: { ...DEFAULT_SLIDE_GRADIENT, enabled: false },
      },
    }));
  };

  const applyGradientRecipe = (recipe: GradientPresetRecipe) => {
    updateSlideGradient(gradientSlide, {
      enabled: true,
      type: recipe.type,
      angle: recipe.angle,
      startColor: recipe.startColor,
      midColor: recipe.midColor,
      useMidColor: recipe.useMidColor,
      endColor: recipe.endColor,
      midpoint: recipe.midpoint,
    });
  };

  const swapGradientColors = () => {
    const start = currentGradient.enabled
      ? currentGradient.startColor
      : currentSlideTheme.bgStart;
    const end = currentGradient.enabled
      ? currentGradient.endColor
      : currentSlideTheme.bgEnd;
    updateSlideGradient(gradientSlide, {
      enabled: true,
      startColor: end,
      endColor: start,
    });
  };

  const activeStoryFrameStyle: StoryFrameStyle = product.storyFrameStyle ?? 'single';
  const activePhotoShape: PhotoShape = currentTransform.photoShape ?? 'auto';
  const activePhotoBorder: PhotoBorderStyle = currentTransform.photoBorder ?? 'thin';

  return (
    <div className="flex h-[calc(100dvh-4rem)] flex-col-reverse overflow-hidden md:flex-row">
      {/* Controls Pane: Bottom scrollable on mobile (under pinned live preview), Right scrollable column on desktop */}
      <section className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-[#E6D5C8] bg-[#F3E9DF] px-4 py-4 md:h-full md:w-[390px] md:flex-none md:border-t-0 md:border-l md:px-5 md:py-5 lg:w-[440px] xl:w-[480px]">
        <div className="mb-4 border-b border-[#E6D5C8] pb-3.5">
          <h1 className="text-sm font-extrabold text-[#4A2535]">
            تنظیمات تصویر، لوگو، وکتور، نور و رنگ‌بندی
          </h1>
          <p className="mt-0.5 text-[11px] text-[#856371]">
            {isMobileView
              ? 'پیش‌نمایش بالا ثابت می‌ماند؛ تغییرات زیر را همزمان ببینید'
              : 'بارگذاری عکس، تغییر لوگو، تبدیل به وکتور، قاب، نورپردازی و رنگ‌بندی'}
          </p>
        </div>

        <div className="space-y-7 pb-6">
          {/* 1. 3-Slide Independent Photos & Framing */}
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-[#4A2535]">
                ۱. عکس‌های اسلاید ۱، ۲ و ۳ (تا ۳ تصویر مجزا)
              </label>
              <button
                type="button"
                onClick={() => triggerUploadFor('all')}
                className="text-[11px] font-semibold text-[#8C2D52] transition-colors hover:text-[#702040] whitespace-nowrap"
              >
                بارگذاری یک عکس برای همه
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            {/* 3 Independent Slide Photo Slots */}
            <div className="grid grid-cols-3 gap-2">
              {([1, 2, 3] as const).map((sNum) => {
                const imgSrc = getSlideImageUrl(product, sNum);
                const img1 = getSlideImageUrl(product, 1);
                const img2 = getSlideImageUrl(product, 2);
                const img3 = getSlideImageUrl(product, 3);
                const allSame = img1 === img2 && img2 === img3;
                const differsFromSlide1 = sNum !== 1 && imgSrc !== img1;
                const isSelected = framingSlide === sNum;
                return (
                  <div
                    key={sNum}
                    className={`flex flex-col overflow-hidden rounded-xl border bg-white transition-colors ${
                      isSelected
                        ? 'border-[#8C2D52] ring-1 ring-[#8C2D52]/35'
                        : 'border-[#E6D5C8]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectFramingSlide(sNum)}
                      className="relative aspect-[4/3] w-full overflow-hidden bg-[#E8D8CC]"
                    >
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={`تصویر اسلاید ${toPersianDigits(sNum)}`}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[#856371]">
                          <Upload className="h-4 w-4" />
                        </div>
                      )}
                      <span className="absolute top-1.5 right-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        اسلاید {toPersianDigits(sNum)}
                      </span>
                    </button>

                    <div className="flex flex-col gap-1 p-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          handleSelectFramingSlide(sNum);
                          triggerUploadFor(sNum);
                        }}
                        className="flex h-7 w-full items-center justify-center gap-1 rounded-md bg-[#8C2D52] text-[10.5px] font-semibold text-white transition-colors hover:bg-[#702040] whitespace-nowrap"
                      >
                        <Upload className="h-3 w-3 shrink-0" />
                        انتخاب عکس
                      </button>

                      {imgSrc && !allSame ? (
                        <div className="flex items-center justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => onSyncSlideImageToAll(sNum)}
                            className="flex-1 truncate text-[9.5px] font-semibold text-[#8C2D52] hover:underline"
                          >
                            اعمال روی همه
                          </button>
                          <button
                            type="button"
                            onClick={() => onClearSlideImage(sNum)}
                            title="حذف تصویر این اسلاید"
                            className="text-[9.5px] font-medium text-[#856371] hover:text-red-700"
                          >
                            حذف
                          </button>
                        </div>
                      ) : imgSrc && differsFromSlide1 ? (
                        <button
                          type="button"
                          onClick={() => onClearSlideImage(sNum)}
                          className="text-center text-[9.5px] font-medium text-[#856371] hover:text-red-700"
                        >
                          حذف تصویر
                        </button>
                      ) : (
                        <span className="text-center text-[9.5px] text-[#856371]">
                          {imgSrc ? 'عکس مجزا قابل انتخاب' : 'بدون تصویر'}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Drag & Drop Quick Upload Area for Active Slide */}
            <div
              onClick={() => triggerUploadFor(framingSlide)}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  triggerUploadFor(framingSlide);
                }
              }}
              className={`mt-2.5 flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed px-3.5 py-2.5 transition-colors ${
                isDragging
                  ? 'border-[#8C2D52] bg-[#F6E2EA]/70'
                  : 'border-[#E6D5C8] bg-[#FAF6F1] hover:border-[#C48F36]'
              }`}
            >
              <div className="min-w-0 text-right">
                <p className="text-[11.5px] font-bold text-[#4A2535]">
                  بارگذاری مستقیم برای اسلاید {toPersianDigits(framingSlide)}
                </p>
                <p className="mt-0.5 text-[10.5px] text-[#856371]">
                  کلیک کنید یا فایل تصویر (JPG, PNG, WebP) را اینجا بکشید
                </p>
              </div>
              <Upload className="h-4 w-4 shrink-0 text-[#8C2D52]" />
            </div>

            {/* Per-Slide Independent Framing */}
            <div className="mt-3 rounded-xl border border-[#E6D5C8] bg-[#FAF6F1] p-3.5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="grid flex-1 grid-cols-3 gap-1 rounded-lg bg-[#E8D8CC] p-0.5">
                  {([1, 2, 3] as const).map((sNum) => (
                    <button
                      key={sNum}
                      type="button"
                      onClick={() => handleSelectFramingSlide(sNum)}
                      className={`h-7 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        framingSlide === sNum
                          ? 'bg-white text-[#8C2D52] shadow-xs'
                          : 'text-[#856371] hover:text-[#4A2535]'
                      }`}
                    >
                      اسلاید {toPersianDigits(sNum)}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => resetSlideTransform(framingSlide)}
                  title="بازنشانی کادر و نور این اسلاید"
                  className="flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-medium text-[#856371] transition-colors hover:bg-[#E8D8CC] hover:text-[#4A2535] whitespace-nowrap"
                >
                  <RotateCcw className="h-3 w-3" />
                  پیش‌فرض
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] text-[#856371]">
                    <span>بزرگ‌نمایی</span>
                    <span className="tabular-fa font-semibold text-[#4A2535]">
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
                      updateSlideTransform(framingSlide, {
                        zoom: Number(e.target.value),
                      })
                    }
                    className="h-1.5 w-full cursor-pointer accent-[#8C2D52]"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] text-[#856371]">
                    <span>گردی گوشه‌ها</span>
                    <span className="tabular-fa font-semibold text-[#4A2535]">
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
                      updateSlideTransform(framingSlide, {
                        radius: Number(e.target.value),
                      })
                    }
                    className="h-1.5 w-full cursor-pointer accent-[#8C2D52]"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] text-[#856371]">
                    <span>چپ و راست</span>
                    <span className="tabular-fa font-semibold text-[#4A2535]">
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
                      updateSlideTransform(framingSlide, {
                        offsetX: Number(e.target.value),
                      })
                    }
                    className="h-1.5 w-full cursor-pointer accent-[#8C2D52]"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] text-[#856371]">
                    <span>بالا و پایین</span>
                    <span className="tabular-fa font-semibold text-[#4A2535]">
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
                      updateSlideTransform(framingSlide, {
                        offsetY: Number(e.target.value),
                      })
                    }
                    className="h-1.5 w-full cursor-pointer accent-[#8C2D52]"
                  />
                </div>
              </div>
            </div>

            {/* Outer Story Frame & Photo Shape / Border Controls */}
            <div className="mt-3 space-y-3.5 rounded-xl border border-[#E6D5C8] bg-white p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Frame className="h-4 w-4 text-[#8C2D52]" />
                  <span className="text-xs font-bold text-[#4A2535]">
                    قاب دور استوری و شکل کادر تصویر
                  </span>
                </div>
                <span className="text-[10.5px] font-medium text-[#856371]">
                  اسلاید {toPersianDigits(framingSlide)}
                </span>
              </div>

              {/* Full-Frame Edge-to-Edge Toggle */}
              <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-[#8C2D52]/30 bg-[#FDF6F9] px-3 py-2">
                <div>
                  <span className="block text-[11.5px] font-bold text-[#8C2D52]">
                    حالت عکس تمام‌صفحه (فول‌فریم بدون قاب)
                  </span>
                  <span className="block text-[10px] text-[#856371]">
                    عکس کل کادر را پر می‌کند و نام محصول و لوگوی یاس با سایه پایین می‌آیند
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(currentTransform.fullFrame)}
                  onChange={(e) =>
                    updateSlideTransform(framingSlide, {
                      fullFrame: e.target.checked,
                    })
                  }
                  className="h-4 w-4 shrink-0 cursor-pointer accent-[#8C2D52]"
                />
              </label>

              {/* Outer Story Border (including Remove Frame) */}
              <div>
                <span className="mb-1.5 block text-[11px] font-semibold text-[#4A2535]">
                  کادر و قاب دور کل استوری (حذف یا تغییر قاب):
                </span>
                <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
                  {STORY_FRAME_OPTIONS.map((opt) => {
                    const active = activeStoryFrameStyle === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateField('storyFrameStyle', opt.id)}
                        className={`h-8 rounded-lg border px-1.5 text-[10.5px] font-semibold transition-colors whitespace-nowrap ${
                          active
                            ? 'border-[#8C2D52] bg-[#8C2D52] text-white'
                            : 'border-[#E6D5C8] bg-[#FAF6F1] text-[#4A2535] hover:border-[#C48F36]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Photo Shape (Auto / Square / Rectangle / Portrait / Arch / Circle) */}
              <div className="border-t border-[#EADCD1] pt-3">
                <span className="mb-1.5 block text-[11px] font-semibold text-[#4A2535]">
                  شکل و هندسه عکس در اسلاید {toPersianDigits(framingSlide)}:
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {PHOTO_SHAPE_OPTIONS.map((opt) => {
                    const active = activePhotoShape === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          updateSlideTransform(framingSlide, { photoShape: opt.id })
                        }
                        className={`h-8 rounded-lg border px-2 text-[10.5px] font-semibold transition-colors whitespace-nowrap ${
                          active
                            ? 'border-[#8C2D52] bg-[#F6E2EA] text-[#8C2D52] ring-1 ring-[#8C2D52]/35'
                            : 'border-[#E6D5C8] bg-[#FAF6F1] text-[#4A2535] hover:border-[#C48F36]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Photo Inner Border */}
              <div className="border-t border-[#EADCD1] pt-3">
                <span className="mb-1.5 block text-[11px] font-semibold text-[#4A2535]">
                  حاشیه دور خود عکس:
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {PHOTO_BORDER_OPTIONS.map((opt) => {
                    const active = activePhotoBorder === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          updateSlideTransform(framingSlide, { photoBorder: opt.id })
                        }
                        className={`h-8 rounded-lg border px-1.5 text-[10.5px] font-semibold transition-colors whitespace-nowrap ${
                          active
                            ? 'border-[#8C2D52] bg-[#8C2D52] text-white'
                            : 'border-[#E6D5C8] bg-[#FAF6F1] text-[#4A2535] hover:border-[#C48F36]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={applyFrameToAllSlides}
                className={`flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  frameApplied
                    ? 'border-[#8C2D52] bg-[#F6E2EA] text-[#8C2D52]'
                    : 'border-[#E6D5C8] bg-[#FAF6F1] text-[#4A2535] hover:border-[#8C2D52] hover:text-[#8C2D52]'
                }`}
              >
                {frameApplied && <Check className="h-3.5 w-3.5" />}
                {frameApplied
                  ? 'شکل کادر و حاشیه روی هر ۳ اسلاید اعمال شد'
                  : 'اعمال شکل و حاشیه عکس روی هر ۳ اسلاید'}
              </button>
            </div>

            {/* Photo Lighting, Color Grading & Shadow Studio */}
            <div className="mt-3 space-y-3.5 rounded-xl border border-[#E6D5C8] bg-[#FAF6F1] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Sun className="h-4 w-4 text-[#C48F36]" />
                  <span className="text-xs font-bold text-[#4A2535]">
                    نورپردازی، رنگ‌پردازی و سایه عکس (اسلاید {toPersianDigits(framingSlide)})
                  </span>
                </div>
              </div>

              {/* Studio Lighting Presets */}
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {PHOTO_LIGHTING_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => updateSlideTransform(framingSlide, preset.patch)}
                    className="h-8 rounded-lg border border-[#E6D5C8] bg-white px-2 text-[10.5px] font-semibold text-[#4A2535] transition-colors hover:border-[#8C2D52] hover:bg-[#F6E2EA]/50 hover:text-[#8C2D52] whitespace-nowrap"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {/* Color Grading Sliders */}
              <div className="grid grid-cols-2 gap-3 border-t border-[#EADCD1] pt-3">
                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] text-[#856371]">
                    <span>روشنایی</span>
                    <span className="tabular-fa font-semibold text-[#4A2535]">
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
                      updateSlideTransform(framingSlide, {
                        brightness: Number(e.target.value),
                      })
                    }
                    className="h-1.5 w-full cursor-pointer accent-[#8C2D52]"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] text-[#856371]">
                    <span>کنتراست</span>
                    <span className="tabular-fa font-semibold text-[#4A2535]">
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
                      updateSlideTransform(framingSlide, {
                        contrast: Number(e.target.value),
                      })
                    }
                    className="h-1.5 w-full cursor-pointer accent-[#8C2D52]"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] text-[#856371]">
                    <span>غلظت رنگ (Saturation)</span>
                    <span className="tabular-fa font-semibold text-[#4A2535]">
                      {toPersianDigits(currentTransform.saturation)}٪
                    </span>
                  </div>
                  <input
                    type="range"
                    min={40}
                    max={170}
                    step={2}
                    value={currentTransform.saturation}
                    onChange={(e) =>
                      updateSlideTransform(framingSlide, {
                        saturation: Number(e.target.value),
                      })
                    }
                    className="h-1.5 w-full cursor-pointer accent-[#8C2D52]"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] text-[#856371]">
                    <span>دمای نور (سرد / طلایی)</span>
                    <span className="tabular-fa font-semibold text-[#4A2535]">
                      {currentTransform.warmth > 0
                        ? `+${toPersianDigits(currentTransform.warmth)}`
                        : toPersianDigits(currentTransform.warmth)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-30}
                    max={45}
                    step={1}
                    value={currentTransform.warmth}
                    onChange={(e) =>
                      updateSlideTransform(framingSlide, {
                        warmth: Number(e.target.value),
                      })
                    }
                    className="h-1.5 w-full cursor-pointer accent-[#C48F36]"
                  />
                </div>
              </div>

              {/* Studio Spotlight Controls */}
              <div className="space-y-2.5 border-t border-[#EADCD1] pt-3">
                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] text-[#856371]">
                    <span>نورپردازی استودیویی روی عکس</span>
                    <span className="tabular-fa font-semibold text-[#4A2535]">
                      {toPersianDigits(currentTransform.lightIntensity)}٪
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={80}
                    step={2}
                    value={currentTransform.lightIntensity}
                    onChange={(e) =>
                      updateSlideTransform(framingSlide, {
                        lightIntensity: Number(e.target.value),
                      })
                    }
                    className="h-1.5 w-full cursor-pointer accent-[#C48F36]"
                  />
                </div>

                {currentTransform.lightIntensity > 0 && (
                  <>
                    <div className="grid grid-cols-5 gap-1">
                      {LIGHT_DIRECTIONS.map((dir) => (
                        <button
                          key={dir.id}
                          type="button"
                          onClick={() =>
                            updateSlideTransform(framingSlide, {
                              lightAngle: dir.id,
                            })
                          }
                          className={`h-7 rounded-md border text-[10px] font-semibold transition-colors whitespace-nowrap ${
                            currentTransform.lightAngle === dir.id
                              ? 'border-[#8C2D52] bg-[#8C2D52] text-white'
                              : 'border-[#E6D5C8] bg-white text-[#4A2535] hover:border-[#C48F36]'
                          }`}
                        >
                          {dir.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#856371]">رنگ نور:</span>
                      <div className="flex items-center gap-1.5">
                        {STUDIO_LIGHT_SWATCHES.map((sw) => (
                          <button
                            key={sw.hex}
                            type="button"
                            title={sw.label}
                            onClick={() =>
                              updateSlideTransform(framingSlide, {
                                lightColor: sw.hex,
                              })
                            }
                            className={`h-6 w-6 rounded-md border transition-transform hover:scale-105 ${
                              currentTransform.lightColor.toUpperCase() === sw.hex
                                ? 'border-[#8C2D52] ring-2 ring-[#8C2D52]'
                                : 'border-black/15'
                            }`}
                            style={{ backgroundColor: sw.hex }}
                          />
                        ))}
                        <label
                          title="رنگ نور دلخواه"
                          className="relative flex h-6 w-6 cursor-pointer items-center justify-center overflow-hidden rounded-md border border-dashed border-[#C48F36] bg-white text-[#856371]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <input
                            type="color"
                            value={currentTransform.lightColor}
                            onChange={(e) =>
                              updateSlideTransform(framingSlide, {
                                lightColor: e.target.value.toUpperCase(),
                              })
                            }
                            className="absolute inset-0 cursor-pointer opacity-0"
                          />
                        </label>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Photo Vignette & Frame Drop-Shadow Controls */}
              <div className="space-y-3 border-t border-[#EADCD1] pt-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="mb-1 flex items-center justify-between text-[11px] text-[#856371]">
                      <span>سایه دور حاشیه عکس</span>
                      <span className="tabular-fa font-semibold text-[#4A2535]">
                        {toPersianDigits(currentTransform.vignette)}٪
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={75}
                      step={2}
                      value={currentTransform.vignette}
                      onChange={(e) =>
                        updateSlideTransform(framingSlide, {
                          vignette: Number(e.target.value),
                        })
                      }
                      className="h-1.5 w-full cursor-pointer accent-[#8C2D52]"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-[11px] text-[#856371]">
                      <span>سایه زیر کادر عکس</span>
                      <span className="tabular-fa font-semibold text-[#4A2535]">
                        {toPersianDigits(currentTransform.shadowBlur)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={48}
                      step={2}
                      value={currentTransform.shadowBlur}
                      onChange={(e) =>
                        updateSlideTransform(framingSlide, {
                          shadowBlur: Number(e.target.value),
                        })
                      }
                      className="h-1.5 w-full cursor-pointer accent-[#8C2D52]"
                    />
                  </div>
                </div>

                {currentTransform.shadowBlur > 0 && (
                  <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#EADCD1] bg-white p-2.5">
                    <div>
                      <div className="mb-1 flex items-center justify-between text-[10.5px] text-[#856371]">
                        <span>شدت سایه</span>
                        <span className="tabular-fa font-semibold text-[#4A2535]">
                          {toPersianDigits(currentTransform.shadowOpacity)}٪
                        </span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={80}
                        step={2}
                        value={currentTransform.shadowOpacity}
                        onChange={(e) =>
                          updateSlideTransform(framingSlide, {
                            shadowOpacity: Number(e.target.value),
                          })
                        }
                        className="h-1.5 w-full cursor-pointer accent-[#8C2D52]"
                      />
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between text-[10.5px] text-[#856371]">
                        <span>ارتفاع سایه</span>
                        <span className="tabular-fa font-semibold text-[#4A2535]">
                          {toPersianDigits(currentTransform.shadowOffsetY)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-16}
                        max={30}
                        step={2}
                        value={currentTransform.shadowOffsetY}
                        onChange={(e) =>
                          updateSlideTransform(framingSlide, {
                            shadowOffsetY: Number(e.target.value),
                          })
                        }
                        className="h-1.5 w-full cursor-pointer accent-[#8C2D52]"
                      />
                    </div>

                    <label className="col-span-2 flex cursor-pointer items-center justify-between rounded-md border border-[#EADCD1] bg-[#FAF6F1] px-2.5 py-1.5">
                      <span className="text-[11px] font-semibold text-[#4A2535]">
                        رنگ سایه کادر عکس
                      </span>
                      <div className="flex items-center gap-2">
                        <span
                          dir="ltr"
                          className="font-mono text-[10px] text-[#856371]"
                        >
                          {currentTransform.shadowColor}
                        </span>
                        <input
                          type="color"
                          value={currentTransform.shadowColor}
                          onChange={(e) =>
                            updateSlideTransform(framingSlide, {
                              shadowColor: e.target.value.toUpperCase(),
                            })
                          }
                          className="h-6 w-6 cursor-pointer rounded border border-black/15"
                        />
                      </div>
                    </label>
                  </div>
                )}

                <button
                  type="button"
                  onClick={applyLightingToAllSlides}
                  className={`flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    lightingApplied
                      ? 'border-[#8C2D52] bg-[#F6E2EA] text-[#8C2D52]'
                      : 'border-[#E6D5C8] bg-white text-[#4A2535] hover:border-[#8C2D52] hover:text-[#8C2D52]'
                  }`}
                >
                  {lightingApplied && <Check className="h-3.5 w-3.5" />}
                  {lightingApplied
                    ? 'نورپردازی و سایه روی هر ۳ اسلاید اعمال شد'
                    : 'اعمال این نورپردازی و سایه روی هر ۳ اسلاید'}
                </button>
              </div>
            </div>
          </div>

          {/* 2. Product Name, Custom Logo Switcher, SVG Vectorizer & Brand Signature */}
          <div className="space-y-3.5 border-t border-[#E6D5C8] pt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <EmeraldGem size={18} logoUrl={product.brandLogoUrl} />
                <span className="text-xs font-bold text-[#4A2535]">
                  ۲. لوگو، تبدیل به وکتور و امضای برند
                </span>
              </div>
              <span className="text-[11px] text-[#856371]">قابل ویرایش</span>
            </div>

            {/* Custom Brand Logo Upload / Reset Card */}
            <div className="rounded-xl border border-[#E6D5C8] bg-white p-3.5">
              <input
                ref={logoFileInputRef}
                type="file"
                accept="image/*"
                onChange={handleLogoFileChange}
                className="hidden"
              />
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#C48F36]/45 bg-[#FDF3E4] p-0.5 shadow-2xs">
                    <EmeraldGem size={42} logoUrl={product.brandLogoUrl} />
                  </div>
                  <div className="min-w-0">
                    <span className="block truncate text-xs font-bold text-[#4A2535]">
                      {product.brandLogoUrl
                        ? 'لوگوی اختصاصی شما فعال است'
                        : 'آرم رسمی شیرینی یاس'}
                    </span>
                    <span className="block text-[10.5px] text-[#856371]">
                      هر زمان خواستید می‌توانید لوگوی خود را جایگزین کنید
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => logoFileInputRef.current?.click()}
                  className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#8C2D52] px-3 text-[11px] font-semibold text-white transition-colors hover:bg-[#702040] whitespace-nowrap"
                >
                  <Upload className="h-3.5 w-3.5 shrink-0" />
                  تغییر لوگو (آپلود لوگوی جدید)
                </button>
                {product.brandLogoUrl && (
                  <button
                    type="button"
                    onClick={handleResetLogo}
                    className="flex h-8 items-center justify-center gap-1 rounded-lg border border-[#E6D5C8] bg-[#FAF6F1] px-2.5 text-[11px] font-semibold text-[#4A2535] transition-colors hover:border-[#8C2D52] hover:text-[#8C2D52] whitespace-nowrap"
                  >
                    <RotateCcw className="h-3 w-3" />
                    آرم یاس
                  </button>
                )}
              </div>
            </div>

            {/* Image / Logo to Vector (SVG) Converter Studio */}
            <div className="space-y-3 rounded-xl border border-[#E6D5C8] bg-[#FAF6F1] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Wand2 className="h-4 w-4 text-[#C48F36]" />
                  <span className="text-xs font-bold text-[#4A2535]">
                    تبدیل تصویر یا لوگو به وکتور (SVG)
                  </span>
                </div>
                {product.brandLogoVectorSvg && (
                  <button
                    type="button"
                    onClick={handleResetCustomVector}
                    className="text-[10.5px] font-semibold text-[#856371] hover:text-[#8C2D52] whitespace-nowrap"
                  >
                    وکتور پیش‌فرض یاس
                  </button>
                )}
              </div>

              {/* Source selector: Current Logo vs Active Slide Photo */}
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#E8D8CC] p-0.5">
                <button
                  type="button"
                  onClick={() => setVectorSource('logo')}
                  className={`h-7 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    vectorSource === 'logo'
                      ? 'bg-white text-[#8C2D52] shadow-xs'
                      : 'text-[#856371] hover:text-[#4A2535]'
                  }`}
                >
                  تبدیل لوگوی فعلی
                </button>
                <button
                  type="button"
                  onClick={() => setVectorSource('photo')}
                  className={`h-7 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    vectorSource === 'photo'
                      ? 'bg-white text-[#8C2D52] shadow-xs'
                      : 'text-[#856371] hover:text-[#4A2535]'
                  }`}
                >
                  تبدیل عکس اسلاید {toPersianDigits(framingSlide)}
                </button>
              </div>

              {/* Vector Style Selector */}
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    { id: 'color', label: 'رنگی دقیق' },
                    { id: 'gold', label: 'طلایی لوکس' },
                    { id: 'berry', label: 'زرشکی یاس' },
                    { id: 'dark', label: 'تک‌رنگ تیره' },
                  ] as Array<{ id: VectorizeStyle; label: string }>
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setVectorStyle(st.id)}
                    className={`h-7 rounded-md border text-[10px] font-semibold transition-colors whitespace-nowrap ${
                      vectorStyle === st.id
                        ? 'border-[#8C2D52] bg-[#8C2D52] text-white'
                        : 'border-[#E6D5C8] bg-white text-[#4A2535] hover:border-[#C48F36]'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#E6D5C8] bg-white px-3 py-1.5">
                <span className="text-[11px] font-medium text-[#4A2535]">
                  حذف خودکار پس‌زمینه یکدست هنگام تبدیل
                </span>
                <input
                  type="checkbox"
                  checked={vectorRemoveBackdrop}
                  onChange={(e) => setVectorRemoveBackdrop(e.target.checked)}
                  className="h-3.5 w-3.5 cursor-pointer accent-[#8C2D52]"
                />
              </label>

              <button
                type="button"
                onClick={handleVectorize}
                disabled={isVectorizing}
                className="flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-[#C48F36] px-3 text-[11px] font-bold text-white transition-colors hover:bg-[#A87624] disabled:opacity-50 whitespace-nowrap"
              >
                <Wand2 className="h-3.5 w-3.5" />
                {isVectorizing ? 'در حال تبدیل به وکتور...' : 'تبدیل به وکتور (SVG)'}
              </button>

              {vectorError && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[10.5px] text-red-700">
                  {vectorError}
                </p>
              )}

              {vectorPreviewSvg && (
                <div className="flex items-center gap-3 rounded-lg border border-[#E6D5C8] bg-white p-2.5">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#E6D5C8] bg-[#FAF4EC] p-1">
                    <img
                      src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(vectorPreviewSvg)}`}
                      alt="پیش‌نمایش وکتور SVG"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={handleApplyVectorToStickers}
                      className="flex h-7 w-full items-center justify-center gap-1 rounded-md bg-[#8C2D52] px-2 text-[10.5px] font-semibold text-white transition-colors hover:bg-[#702040] whitespace-nowrap"
                    >
                      <Check className="h-3 w-3" />
                      اعمال در عناصر بصری و استوری
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadVectorSvg}
                      className="flex h-7 w-full items-center justify-center gap-1 rounded-md border border-[#E6D5C8] bg-[#FAF6F1] px-2 text-[10.5px] font-semibold text-[#4A2535] transition-colors hover:border-[#8C2D52] hover:text-[#8C2D52] whitespace-nowrap"
                    >
                      <Download className="h-3 w-3" />
                      دانلود فایل وکتور (SVG)
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="studio-product-name"
                className="mb-1 block text-[11px] font-medium text-[#856371]"
              >
                نام محصول روی استوری
              </label>
              <input
                id="studio-product-name"
                type="text"
                value={product.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder="مثلاً: شیرینی تر فرانسوی و نان کروسان کره"
                className="h-9 w-full rounded-lg border border-[#E6D5C8] bg-white px-3 text-xs font-semibold text-[#4A2535] outline-none focus:border-[#8C2D52]"
              />
            </div>

            <div className="space-y-2">
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#E6D5C8] bg-[#FAF6F1] px-3 py-2">
                <span className="text-xs font-semibold text-[#4A2535]">
                  نمایش نام «شیرینی یاس» روی استوری
                </span>
                <input
                  type="checkbox"
                  checked={product.showBrandSignature}
                  onChange={(e) =>
                    updateField('showBrandSignature', e.target.checked)
                  }
                  className="h-4 w-4 cursor-pointer accent-[#8C2D52]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#E6D5C8] bg-[#FAF6F1] px-3 py-2">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[#4A2535]">
                  <EmeraldGem size={16} logoUrl={product.brandLogoUrl} />
                  نمایش نشان شیرینی یاس
                </span>
                <input
                  type="checkbox"
                  checked={product.showEmeraldGem}
                  onChange={(e) =>
                    updateField('showEmeraldGem', e.target.checked)
                  }
                  className="h-4 w-4 cursor-pointer accent-[#8C2D52]"
                />
              </label>
            </div>

            {(product.showBrandSignature || product.showEmeraldGem) && (
              <div className="space-y-2.5 pt-1">
                <div>
                  <span className="mb-1.5 block text-[11px] font-medium text-[#856371]">
                    محل قرارگیری امضای برند
                  </span>
                  <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#E8D8CC] p-1">
                    <button
                      type="button"
                      onClick={() => updateField('brandPosition', 'top')}
                      className={`h-8 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                        product.brandPosition === 'top'
                          ? 'bg-white text-[#8C2D52] shadow-xs'
                          : 'text-[#856371] hover:text-[#4A2535]'
                      }`}
                    >
                      بالای تصویر
                    </button>
                    <button
                      type="button"
                      onClick={() => updateField('brandPosition', 'bottom')}
                      className={`h-8 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                        product.brandPosition === 'bottom'
                          ? 'bg-white text-[#8C2D52] shadow-xs'
                          : 'text-[#856371] hover:text-[#4A2535]'
                      }`}
                    >
                      پایین تصویر
                    </button>
                  </div>
                </div>

                {product.showBrandSignature && (
                  <div>
                    <label
                      htmlFor="studio-brand-name"
                      className="mb-1 block text-[11px] font-medium text-[#856371]"
                    >
                      متن امضای برند
                    </label>
                    <input
                      id="studio-brand-name"
                      type="text"
                      value={product.shopName}
                      onChange={(e) => updateField('shopName', e.target.value)}
                      placeholder="شیرینی یاس"
                      className="h-9 w-full rounded-lg border border-[#E6D5C8] bg-white px-3 text-xs font-semibold text-[#4A2535] outline-none focus:border-[#8C2D52]"
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 3. Visual Elements & Decorative Stickers */}
          <div className="space-y-3 border-t border-[#E6D5C8] pt-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="block text-xs font-bold text-[#4A2535]">
                  ۳. عناصر بصری و استیکرهای تزئینی
                </span>
                <span className="text-[11px] text-[#856371]">
                  آرم رسمی و وکتور یاس، طرح‌های فارسی و انگلیسی YAS و المان‌های شیرینی و نان
                </span>
              </div>
              {activeStickerCount > 0 && (
                <button
                  type="button"
                  onClick={handleClearAllStickers}
                  className="text-[11px] font-medium text-[#856371] transition-colors hover:text-red-600 whitespace-nowrap"
                >
                  خاموش کردن همه
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {STICKER_CATALOG.map((meta) => {
                const found = stickers.find((s) => s.kind === meta.kind);
                const isActive = Boolean(found?.enabled);
                const isFocused = selectedSticker?.kind === meta.kind;
                return (
                  <button
                    key={meta.kind}
                    type="button"
                    onClick={() => handleToggleStickerKind(meta.kind)}
                    className={`relative flex flex-col items-center gap-1.5 rounded-xl border px-2 py-2.5 text-center transition-colors ${
                      isFocused
                        ? 'border-[#8C2D52] bg-[#F6E2EA]/80 ring-1 ring-[#8C2D52]'
                        : isActive
                        ? 'border-[#8C2D52]/50 bg-[#FDF6F9]'
                        : 'border-[#E6D5C8] bg-white hover:border-[#C48F36] hover:bg-[#FAF6F1]'
                    }`}
                  >
                    {isActive && (
                      <span
                        className="absolute top-1.5 left-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#8C2D52] text-white"
                        aria-hidden="true"
                      >
                        <Check className="h-2.5 w-2.5" />
                      </span>
                    )}
                    <div className="flex h-11 w-11 items-center justify-center rounded-lg">
                      <StickerGraphic
                        kind={meta.kind}
                        size={40}
                        customLogoUrl={product.brandLogoUrl}
                        customVectorSvg={product.brandLogoVectorSvg}
                      />
                    </div>
                    <span className="line-clamp-1 text-[10px] font-semibold text-[#4A2535]">
                      {meta.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {selectedSticker && (
              <div className="space-y-3 rounded-xl border border-[#E6D5C8] bg-[#FAF6F1] p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <StickerGraphic
                      kind={selectedSticker.kind}
                      size={26}
                      customLogoUrl={product.brandLogoUrl}
                      customVectorSvg={product.brandLogoVectorSvg}
                      className="shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="block truncate text-xs font-bold text-[#4A2535]">
                        {getStickerMeta(selectedSticker.kind).label}
                      </span>
                      <span className="text-[10.5px] text-[#856371]">
                        {getStickerMeta(selectedSticker.kind).groupLabel}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateSticker(selectedSticker.kind, {
                        enabled: false,
                      })
                    }
                    className="flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-medium text-[#856371] hover:bg-[#E8D8CC] hover:text-red-700 whitespace-nowrap"
                  >
                    <X className="h-3.5 w-3.5" />
                    حذف از تصویر
                  </button>
                </div>

                <div>
                  <span className="mb-1 block text-[11px] font-medium text-[#856371]">
                    نمایش در کدام اسلاید؟
                  </span>
                  <div className="grid grid-cols-4 gap-1 rounded-lg bg-[#E8D8CC] p-0.5">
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
                          handleUpdateSticker(selectedSticker.kind, {
                            slides: opt.id,
                          })
                        }
                        className={`h-7 rounded-md text-[10.5px] font-semibold transition-colors whitespace-nowrap ${
                          selectedSticker.slides === opt.id
                            ? 'bg-white text-[#8C2D52] shadow-xs'
                            : 'text-[#856371] hover:text-[#4A2535]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="mb-1 block text-[11px] font-medium text-[#856371]">
                    جایگاه سریع در کادر
                  </span>
                  <div className="grid grid-cols-5 gap-1">
                    {[
                      { label: 'بالا راست', x: 83, y: 19 },
                      { label: 'بالا چپ', x: 17, y: 19 },
                      { label: 'وسط', x: 50, y: 50 },
                      { label: 'پایین راست', x: 83, y: 78 },
                      { label: 'پایین چپ', x: 17, y: 78 },
                    ].map((pos) => (
                      <button
                        key={pos.label}
                        type="button"
                        onClick={() =>
                          handleUpdateSticker(selectedSticker.kind, {
                            x: pos.x,
                            y: pos.y,
                          })
                        }
                        className="h-7 rounded-md border border-[#E6D5C8] bg-white text-[10px] font-medium text-[#4A2535] transition-colors hover:border-[#8C2D52] whitespace-nowrap"
                      >
                        {pos.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-0.5">
                  <div>
                    <div className="mb-1 flex items-center justify-between text-[11px] text-[#856371]">
                      <span>اندازه (بزرگ‌نمایی تا ۴۰۰٪)</span>
                      <span className="tabular-fa font-semibold text-[#4A2535]">
                        {toPersianDigits(Math.round(selectedSticker.scale * 100))}٪
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.4}
                      max={4.0}
                      step={0.05}
                      value={selectedSticker.scale}
                      onChange={(e) =>
                        handleUpdateSticker(selectedSticker.kind, {
                          scale: Number(e.target.value),
                        })
                      }
                      className="h-1.5 w-full cursor-pointer accent-[#8C2D52]"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-[11px] text-[#856371]">
                      <span>چرخش</span>
                      <span className="tabular-fa font-semibold text-[#4A2535]">
                        {toPersianDigits(selectedSticker.rotation)}°
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-45}
                      max={45}
                      step={1}
                      value={selectedSticker.rotation}
                      onChange={(e) =>
                        handleUpdateSticker(selectedSticker.kind, {
                          rotation: Number(e.target.value),
                        })
                      }
                      className="h-1.5 w-full cursor-pointer accent-[#8C2D52]"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-[11px] text-[#856371]">
                      <span>موقعیت افقی</span>
                      <span className="tabular-fa font-semibold text-[#4A2535]">
                        {toPersianDigits(selectedSticker.x)}٪
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={selectedSticker.x}
                      onChange={(e) =>
                        handleUpdateSticker(selectedSticker.kind, {
                          x: Number(e.target.value),
                        })
                      }
                      className="h-1.5 w-full cursor-pointer accent-[#8C2D52]"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-[11px] text-[#856371]">
                      <span>موقعیت عمودی</span>
                      <span className="tabular-fa font-semibold text-[#4A2535]">
                        {toPersianDigits(selectedSticker.y)}٪
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={selectedSticker.y}
                      onChange={(e) =>
                        handleUpdateSticker(selectedSticker.kind, {
                          y: Number(e.target.value),
                        })
                      }
                      className="h-1.5 w-full cursor-pointer accent-[#8C2D52]"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 4. Auto Product-Matched 3-Slide Contrast Palette */}
          <div className="border-t border-[#E6D5C8] pt-6">
            <div className="mb-2.5 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Palette className="h-4 w-4 text-[#8C2D52]" />
                <span className="text-xs font-bold text-[#4A2535]">
                  ۴. تنوع رنگ سه‌اسلایده همرنگ محصول
                </span>
              </div>
              <button
                type="button"
                onClick={onReExtractColor}
                className="flex items-center gap-1 text-[11px] font-medium text-[#856371] transition-colors hover:text-[#4A2535] whitespace-nowrap"
              >
                <RefreshCw
                  className={`h-3 w-3 ${isExtractingColor ? 'animate-spin' : ''}`}
                />
                استخراج مجدد
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#E8D8CC] p-1">
              {moods.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => updateField('colorMood', m.id)}
                  className={`h-8 rounded-md px-2 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    product.colorMood === m.id
                      ? 'bg-white text-[#8C2D52] shadow-xs'
                      : 'text-[#856371] hover:text-[#4A2535]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="mt-3">
              <p className="mb-2 text-[11px] text-[#856371]">
                رنگ‌های استخراج‌شده از تصویر محصول (اولویت خودکار با عکس محصول است):
              </p>
              <div className="flex items-center gap-2">
                {extractedPalette.swatches.map((hex) => {
                  const isSelected =
                    product.selectedColorHex.toUpperCase() === hex.toUpperCase();
                  return (
                    <button
                      key={hex}
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          autoColorMatch: true,
                          selectedColorHex: hex,
                        }))
                      }
                      title={`رنگ ${hex}`}
                      aria-label={`انتخاب رنگ ${hex}`}
                      className={`relative flex h-9 w-9 items-center justify-center rounded-lg border transition-transform hover:scale-105 ${
                        isSelected
                          ? 'border-[#8C2D52] ring-2 ring-[#8C2D52] ring-offset-2'
                          : 'border-black/15'
                      }`}
                      style={{ backgroundColor: hex }}
                    >
                      {isSelected && (
                        <Check className="h-4 w-4 text-white drop-shadow" />
                      )}
                    </button>
                  );
                })}

                <label
                  title="انتخاب رنگ دلخواه"
                  className="relative flex h-9 w-9 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed border-[#E6D5C8] bg-[#FAF6F1] text-[#856371] hover:border-[#C48F36]"
                >
                  <Plus className="h-4 w-4" />
                  <input
                    type="color"
                    value={product.selectedColorHex}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        autoColorMatch: false,
                        selectedColorHex: e.target.value.toUpperCase(),
                      }))
                    }
                    className="absolute inset-0 cursor-pointer opacity-0"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* 5. Advanced Background Gradient Studio */}
          <div className="space-y-4 border-t border-[#E6D5C8] pt-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Sliders className="h-4 w-4 text-[#8C2D52]" />
                <div>
                  <span className="block text-xs font-bold text-[#4A2535]">
                    ۵. تنظیمات پیشرفته گرادینت پس‌زمینه
                  </span>
                  <span className="text-[11px] text-[#856371]">
                    کنترل دقیق زاویه، نوع گرادینت و ترکیب رنگ هر اسلاید
                  </span>
                </div>
              </div>
              {currentGradient.enabled && (
                <button
                  type="button"
                  onClick={() => resetSlideGradientToAuto(gradientSlide)}
                  className="flex items-center gap-1 text-[11px] font-medium text-[#856371] transition-colors hover:text-[#4A2535] whitespace-nowrap"
                >
                  <RotateCcw className="h-3 w-3" />
                  خودکار
                </button>
              )}
            </div>

            {/* Slide Selector for Gradient */}
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#E8D8CC] p-1">
              {([1, 2, 3] as const).map((sNum) => {
                const isCustom = Boolean(product.slideGradients?.[sNum]?.enabled);
                return (
                  <button
                    key={sNum}
                    type="button"
                    onClick={() => handleSelectGradientSlide(sNum)}
                    className={`h-8 rounded-md px-2 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      gradientSlide === sNum
                        ? 'bg-white text-[#8C2D52] shadow-xs'
                        : 'text-[#856371] hover:text-[#4A2535]'
                    }`}
                  >
                    اسلاید {toPersianDigits(sNum)}
                    {isCustom ? ' · دستی' : ''}
                  </button>
                );
              })}
            </div>

            {/* Live Gradient Preview Bar + Enable Switch */}
            <div className="overflow-hidden rounded-xl border border-[#E6D5C8]">
              <div
                className="flex h-12 w-full items-center justify-between px-3.5 text-[11px] font-semibold transition-colors"
                style={{
                  background: buildCssGradient(currentSlideTheme),
                  color: currentSlideTheme.textPrimary,
                }}
              >
                <span>
                  {currentGradient.enabled
                    ? currentSlideTheme.gradientType === 'radial'
                      ? 'گرادینت شعاعی سفارشی'
                      : `گرادینت خطی · زاویه ${toPersianDigits(Math.round(currentSlideTheme.gradientAngle))}°`
                    : 'حالت خودکار همرنگ محصول'}
                </span>
                <span className="tabular-fa opacity-85">
                  اسلاید {toPersianDigits(gradientSlide)}
                </span>
              </div>

              <label className="flex cursor-pointer items-center justify-between bg-[#FAF6F1] px-3.5 py-2.5">
                <span className="text-xs font-semibold text-[#4A2535]">
                  فعال‌سازی گرادینت سفارشی برای اسلاید {toPersianDigits(gradientSlide)}
                </span>
                <input
                  type="checkbox"
                  checked={currentGradient.enabled}
                  onChange={(e) =>
                    updateSlideGradient(gradientSlide, {
                      enabled: e.target.checked,
                    })
                  }
                  className="h-4 w-4 cursor-pointer accent-[#8C2D52]"
                />
              </label>
            </div>

            {/* Curated Artisanal Gradient Presets */}
            <div>
              <span className="mb-2 block text-[11px] font-medium text-[#856371]">
                ترکیب‌های آماده (با یک کلیک اعمال می‌شود):
              </span>
              <div className="grid grid-cols-3 gap-2">
                {GRADIENT_RECIPES.map((recipe) => {
                  const previewCss =
                    recipe.type === 'radial'
                      ? `radial-gradient(circle at 50% 34%, ${recipe.startColor} 0%, ${recipe.midColor} ${recipe.midpoint}%, ${recipe.endColor} 100%)`
                      : recipe.useMidColor
                      ? `linear-gradient(${recipe.angle}deg, ${recipe.startColor} 0%, ${recipe.midColor} ${recipe.midpoint}%, ${recipe.endColor} 100%)`
                      : `linear-gradient(${recipe.angle}deg, ${recipe.startColor} 0%, ${recipe.endColor} 100%)`;

                  return (
                    <button
                      key={recipe.id}
                      type="button"
                      onClick={() => applyGradientRecipe(recipe)}
                      className="group flex flex-col overflow-hidden rounded-lg border border-[#E6D5C8] bg-white text-right transition-colors hover:border-[#8C2D52]"
                    >
                      <span
                        className="block h-7 w-full"
                        style={{ background: previewCss }}
                        aria-hidden="true"
                      />
                      <span className="truncate px-2 py-1.5 text-[10.5px] font-semibold text-[#4A2535]">
                        {recipe.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Detailed Controls: Type, Angle, Color Stops, Midpoint & Glow */}
            <div className="space-y-4 rounded-xl border border-[#E6D5C8] bg-[#FAF6F1] p-3.5">
              {/* Gradient Type */}
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#E8D8CC] p-0.5">
                <button
                  type="button"
                  onClick={() =>
                    updateSlideGradient(gradientSlide, {
                      enabled: true,
                      type: 'linear',
                    })
                  }
                  className={`h-8 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    currentSlideTheme.gradientType === 'linear'
                      ? 'bg-white text-[#8C2D52] shadow-xs'
                      : 'text-[#856371] hover:text-[#4A2535]'
                  }`}
                >
                  گرادینت خطی
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateSlideGradient(gradientSlide, {
                      enabled: true,
                      type: 'radial',
                    })
                  }
                  className={`h-8 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    currentSlideTheme.gradientType === 'radial'
                      ? 'bg-white text-[#8C2D52] shadow-xs'
                      : 'text-[#856371] hover:text-[#4A2535]'
                  }`}
                >
                  گرادینت شعاعی
                </button>
              </div>

              {/* Angle Control (Linear Mode) */}
              {currentSlideTheme.gradientType === 'linear' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-[#856371]">
                    <div className="flex items-center gap-2">
                      <span
                        className="relative flex h-6 w-6 items-center justify-center rounded-full border border-[#E6D5C8] bg-white"
                        aria-hidden="true"
                      >
                        <span
                          className="block h-2.5 w-[2px] origin-bottom -translate-y-1 rounded-full bg-[#8C2D52]"
                          style={{
                            transform: `rotate(${currentSlideTheme.gradientAngle}deg)`,
                          }}
                        />
                      </span>
                      <span>زاویه تابش گرادینت</span>
                    </div>
                    <span className="tabular-fa font-bold text-[#4A2535]">
                      {toPersianDigits(Math.round(currentSlideTheme.gradientAngle))}°
                    </span>
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={360}
                    step={5}
                    value={currentSlideTheme.gradientAngle}
                    onChange={(e) =>
                      updateSlideGradient(gradientSlide, {
                        enabled: true,
                        type: 'linear',
                        angle: Number(e.target.value),
                      })
                    }
                    className="h-1.5 w-full cursor-pointer accent-[#8C2D52]"
                  />

                  <div className="grid grid-cols-5 gap-1">
                    {[
                      { label: 'عمودی', deg: 180 },
                      { label: 'مورب ↘', deg: 135 },
                      { label: 'افقی', deg: 90 },
                      { label: 'مورب ↙', deg: 225 },
                      { label: 'معکوس', deg: 0 },
                    ].map((dir) => (
                      <button
                        key={dir.deg}
                        type="button"
                        onClick={() =>
                          updateSlideGradient(gradientSlide, {
                            enabled: true,
                            type: 'linear',
                            angle: dir.deg,
                          })
                        }
                        className={`h-7 rounded-md border text-[10px] font-semibold transition-colors whitespace-nowrap ${
                          Math.round(currentSlideTheme.gradientAngle) === dir.deg &&
                          currentGradient.enabled
                            ? 'border-[#8C2D52] bg-[#8C2D52] text-white'
                            : 'border-[#E6D5C8] bg-white text-[#4A2535] hover:border-[#C48F36]'
                        }`}
                      >
                        {dir.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Color Stops: Start, Optional Mid, End + Swap */}
              <div className="space-y-2.5 border-t border-[#EADCD1] pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#4A2535]">
                    ترکیب رنگ‌های گرادینت
                  </span>
                  <button
                    type="button"
                    onClick={swapGradientColors}
                    className="flex items-center gap-1 text-[11px] font-medium text-[#856371] transition-colors hover:text-[#4A2535] whitespace-nowrap"
                  >
                    <ArrowLeftRight className="h-3 w-3" />
                    جابه‌جایی رنگ‌ها
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#E6D5C8] bg-white px-2.5 py-2">
                    <input
                      type="color"
                      value={currentSlideTheme.bgStart}
                      onChange={(e) =>
                        updateSlideGradient(gradientSlide, {
                          enabled: true,
                          startColor: e.target.value.toUpperCase(),
                        })
                      }
                      className="h-7 w-7 shrink-0 cursor-pointer rounded border border-black/15"
                    />
                    <div className="min-w-0">
                      <span className="block text-[10.5px] font-semibold text-[#4A2535]">
                        رنگ شروع
                      </span>
                      <span
                        dir="ltr"
                        className="block truncate font-mono text-[10px] text-[#856371]"
                      >
                        {currentSlideTheme.bgStart}
                      </span>
                    </div>
                  </label>

                  <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#E6D5C8] bg-white px-2.5 py-2">
                    <input
                      type="color"
                      value={currentSlideTheme.bgEnd}
                      onChange={(e) =>
                        updateSlideGradient(gradientSlide, {
                          enabled: true,
                          endColor: e.target.value.toUpperCase(),
                        })
                      }
                      className="h-7 w-7 shrink-0 cursor-pointer rounded border border-black/15"
                    />
                    <div className="min-w-0">
                      <span className="block text-[10.5px] font-semibold text-[#4A2535]">
                        رنگ پایان
                      </span>
                      <span
                        dir="ltr"
                        className="block truncate font-mono text-[10px] text-[#856371]"
                      >
                        {currentSlideTheme.bgEnd}
                      </span>
                    </div>
                  </label>
                </div>

                {/* Optional 3rd Middle Color Stop */}
                <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#E6D5C8] bg-white px-3 py-2">
                  <span className="text-[11px] font-semibold text-[#4A2535]">
                    افزودن رنگ میانی (ترکیب سه‌رنگه)
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(currentGradient.enabled && currentGradient.useMidColor)}
                    onChange={(e) =>
                      updateSlideGradient(gradientSlide, {
                        enabled: true,
                        useMidColor: e.target.checked,
                        midColor:
                          currentGradient.midColor ||
                          mixHexColors(
                            currentSlideTheme.bgStart,
                            currentSlideTheme.bgEnd,
                            0.5
                          ),
                      })
                    }
                    className="h-4 w-4 cursor-pointer accent-[#8C2D52]"
                  />
                </label>

                {currentGradient.enabled && currentGradient.useMidColor && (
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#E6D5C8] bg-white px-2.5 py-2">
                    <input
                      type="color"
                      value={currentGradient.midColor}
                      onChange={(e) =>
                        updateSlideGradient(gradientSlide, {
                          enabled: true,
                          useMidColor: true,
                          midColor: e.target.value.toUpperCase(),
                        })
                      }
                      className="h-7 w-7 shrink-0 cursor-pointer rounded border border-black/15"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="block text-[11px] font-semibold text-[#4A2535]">
                        رنگ میانی
                      </span>
                      <span
                        dir="ltr"
                        className="block font-mono text-[10px] text-[#856371]"
                      >
                        {currentGradient.midColor}
                      </span>
                    </div>
                  </label>
                )}

                {/* Midpoint / Blend Balance Slider */}
                <div className="pt-1">
                  <div className="mb-1 flex items-center justify-between text-[11px] text-[#856371]">
                    <span>نقطه ترکیب رنگ‌ها</span>
                    <span className="tabular-fa font-semibold text-[#4A2535]">
                      {toPersianDigits(Math.round(currentSlideTheme.gradientMidpoint))}٪
                    </span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={85}
                    step={1}
                    value={currentSlideTheme.gradientMidpoint}
                    onChange={(e) =>
                      updateSlideGradient(gradientSlide, {
                        enabled: true,
                        midpoint: Number(e.target.value),
                      })
                    }
                    className="h-1.5 w-full cursor-pointer accent-[#8C2D52]"
                  />
                </div>

                {/* Background Lighting & Depth Vignette Controls (works in both auto & custom gradient) */}
                <div className="space-y-2.5 border-t border-[#EADCD1] pt-3">
                  <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#E6D5C8] bg-white px-3 py-2">
                    <span className="text-[11px] font-semibold text-[#4A2535]">
                      نورپردازی نرم پس‌زمینه (Ambient Glow)
                    </span>
                    <input
                      type="checkbox"
                      checked={currentSlideTheme.softGlow}
                      onChange={(e) =>
                        updateSlideGradient(gradientSlide, {
                          softGlow: e.target.checked,
                        })
                      }
                      className="h-4 w-4 cursor-pointer accent-[#8C2D52]"
                    />
                  </label>

                  {currentSlideTheme.softGlow && (
                    <div className="space-y-2.5 rounded-lg border border-[#EADCD1] bg-white p-2.5">
                      <div>
                        <div className="mb-1 flex items-center justify-between text-[10.5px] text-[#856371]">
                          <span>شدت نور پس‌زمینه</span>
                          <span className="tabular-fa font-semibold text-[#4A2535]">
                            {toPersianDigits(Math.round(currentSlideTheme.glowIntensity))}٪
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={85}
                          step={2}
                          value={currentSlideTheme.glowIntensity}
                          onChange={(e) =>
                            updateSlideGradient(gradientSlide, {
                              softGlow: true,
                              glowIntensity: Number(e.target.value),
                            })
                          }
                          className="h-1.5 w-full cursor-pointer accent-[#C48F36]"
                        />
                      </div>

                      <div className="grid grid-cols-4 gap-1">
                        {GLOW_POSITIONS.map((pos) => (
                          <button
                            key={pos.id}
                            type="button"
                            onClick={() =>
                              updateSlideGradient(gradientSlide, {
                                softGlow: true,
                                glowPosition: pos.id,
                              })
                            }
                            className={`h-7 rounded-md border text-[10px] font-semibold transition-colors whitespace-nowrap ${
                              currentSlideTheme.glowPosition === pos.id
                                ? 'border-[#8C2D52] bg-[#8C2D52] text-white'
                                : 'border-[#E6D5C8] bg-[#FAF6F1] text-[#4A2535] hover:border-[#C48F36]'
                            }`}
                          >
                            {pos.label}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] text-[#856371]">رنگ نور پس‌زمینه:</span>
                        <div className="flex items-center gap-1.5">
                          {STUDIO_LIGHT_SWATCHES.map((sw) => (
                            <button
                              key={sw.hex}
                              type="button"
                              title={sw.label}
                              onClick={() =>
                                updateSlideGradient(gradientSlide, {
                                  softGlow: true,
                                  glowColor: sw.hex,
                                })
                              }
                              className={`h-5 w-5 rounded border ${
                                currentSlideTheme.glowColor.toUpperCase() === sw.hex
                                  ? 'border-[#8C2D52] ring-2 ring-[#8C2D52]'
                                  : 'border-black/15'
                              }`}
                              style={{ backgroundColor: sw.hex }}
                            />
                          ))}
                          <input
                            type="color"
                            value={currentSlideTheme.glowColor}
                            onChange={(e) =>
                              updateSlideGradient(gradientSlide, {
                                softGlow: true,
                                glowColor: e.target.value.toUpperCase(),
                              })
                            }
                            className="h-5 w-5 cursor-pointer rounded border border-black/15"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div>
                    <div className="mb-1 flex items-center justify-between text-[11px] text-[#856371]">
                      <span>سایه عمق حاشیه پس‌زمینه</span>
                      <span className="tabular-fa font-semibold text-[#4A2535]">
                        {toPersianDigits(Math.round(currentSlideTheme.bgVignette))}٪
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={65}
                      step={2}
                      value={currentSlideTheme.bgVignette}
                      onChange={(e) =>
                        updateSlideGradient(gradientSlide, {
                          bgVignette: Number(e.target.value),
                        })
                      }
                      className="h-1.5 w-full cursor-pointer accent-[#8C2D52]"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={applyCurrentGradientToAll}
                  className={`flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                    gradientApplied
                      ? 'border-[#8C2D52] bg-[#F6E2EA] text-[#8C2D52]'
                      : 'border-[#E6D5C8] bg-white text-[#4A2535] hover:border-[#8C2D52] hover:bg-[#FAF4EC]'
                  }`}
                >
                  {gradientApplied && <Check className="h-4 w-4" />}
                  {gradientApplied
                    ? 'گرادینت و نور پس‌زمینه روی هر ۳ اسلاید اعمال شد'
                    : 'اعمال این گرادینت و نور پس‌زمینه روی هر ۳ اسلاید'}
                </button>
              </div>
            </div>
          </div>
        </div>
        <div className="border-t border-[#E6D5C8] pt-3 text-center">
          <span className="text-[11px] font-medium text-[#856371]">
            تمامی تغییرات به‌صورت خودکار ذخیره می‌شوند
          </span>
        </div>
      </section>

      {/* Live Preview Stage: Fixed/Pinned at Top on Mobile, Left Column on Desktop */}
      <section className="flex shrink-0 flex-col border-b border-[#E6D5C8] bg-[#FAF4EC] px-3 py-2 md:h-full md:flex-1 md:border-b-0 md:px-5 md:py-4 lg:px-8">
        <div className="mb-2 flex shrink-0 items-center justify-between gap-2 md:mb-3 md:flex-wrap md:border-b md:border-[#E6D5C8] md:pb-3">
          <div className="hidden min-w-0 md:block">
            <h2 className="text-sm font-extrabold text-[#4A2535] sm:text-base">
              پیش‌نمایش زنده تغییرات
            </h2>
            <p className="mt-0.5 text-[11px] text-[#856371]">
              تصویر هنگام اسکرول تنظیمات ثابت می‌ماند تا همه تغییرات را لحظه‌ای ببینید
            </p>
          </div>

          <div className="flex w-full items-center justify-between gap-2 md:w-auto md:justify-end">
            <div className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#E8D8CC] p-0.5 md:flex-none md:p-1">
              {(
                [
                  { id: 1, label: 'اسلاید ۱' },
                  { id: 2, label: 'اسلاید ۲' },
                  { id: 3, label: 'اسلاید ۳' },
                  { id: 'all', label: 'هر ۳ اسلاید' },
                ] as Array<{ id: 1 | 2 | 3 | 'all'; label: string }>
              ).map((opt) => (
                <button
                  key={String(opt.id)}
                  type="button"
                  onClick={() => {
                    setPreviewMode(opt.id);
                    if (opt.id !== 'all') {
                      setFramingSlide(opt.id);
                      setGradientSlide(opt.id);
                    }
                  }}
                  className={`h-7 flex-1 rounded-md px-2 text-[11px] font-semibold transition-colors whitespace-nowrap md:h-8 md:flex-none md:px-2.5 md:text-xs ${
                    previewMode === opt.id
                      ? 'bg-white text-[#8C2D52] shadow-xs'
                      : 'text-[#856371] hover:text-[#4A2535]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {previewMode !== 'all' && (
              <button
                type="button"
                onClick={() => onDownloadSlide(previewMode)}
                disabled={downloadingTarget !== null}
                aria-label={`دانلود اسلاید ${toPersianDigits(previewMode)}`}
                className="flex h-8 shrink-0 items-center gap-1 rounded-lg border border-[#E6D5C8] bg-white px-2.5 text-[11px] font-semibold text-[#8C2D52] transition-colors hover:border-[#8C2D52] disabled:opacity-50 md:hidden whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                دانلود
              </button>
            )}
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col items-center justify-center">
          {previewMode === 'all' ? (
            <div className="grid w-full max-w-[960px] grid-cols-3 gap-2 md:gap-4">
              {([1, 2, 3] as const).map((num) => (
                <div key={num} className="flex flex-col items-center gap-1 md:gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewMode(num);
                      setFramingSlide(num);
                      setGradientSlide(num);
                    }}
                    className="text-[10.5px] font-bold text-[#4A2535] transition-colors hover:text-[#8C2D52] md:text-xs whitespace-nowrap"
                  >
                    اسلاید {toPersianDigits(num)}
                  </button>
                  <div className="w-full max-w-[min(92px,calc(24dvh*9/16))] overflow-hidden rounded-[12px] shadow-sm ring-1 ring-black/10 md:max-w-[min(260px,calc((100dvh-14.5rem)*9/16))] md:min-w-[130px] md:rounded-[20px]">
                    <ResponsiveSlideFrame
                      slideNumber={num}
                      product={product}
                      theme={getSlideTheme(palette, num)}
                      compact
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex w-full flex-col items-center justify-center gap-2 md:gap-3">
              <div className="w-[min(144px,calc(27dvh*9/16))] overflow-hidden rounded-[14px] shadow-md ring-1 ring-black/10 md:w-full md:max-w-[min(330px,calc((100dvh-15rem)*9/16))] md:min-w-[170px] md:rounded-[22px]">
                <ResponsiveSlideFrame
                  slideNumber={previewMode}
                  product={product}
                  theme={getSlideTheme(palette, previewMode)}
                />
              </div>

              <button
                type="button"
                onClick={() => onDownloadSlide(previewMode)}
                disabled={downloadingTarget !== null}
                className="hidden h-9 items-center gap-2 rounded-lg border border-[#E6D5C8] bg-white px-4 text-xs font-semibold text-[#4A2535] transition-colors hover:border-[#C48F36] hover:bg-[#FAF4EC] disabled:opacity-50 md:flex whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5 text-[#8C2D52]" />
                {downloadingTarget === previewMode
                  ? 'در حال ذخیره...'
                  : `دانلود اسلاید ${toPersianDigits(previewMode)} (PNG)`}
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
