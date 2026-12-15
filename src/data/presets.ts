import {
  BakerySuggestion,
  CategoryPreset,
  CustomCategory,
  ProductCategory,
  ProductSpec,
  SlideImageTransform,
  SlideTransformMap,
  StoryProduct,
} from '../types/story';
import { createDefaultSlideGradients } from '../utils/colorExtractor';

export function resolvePresetImageUrl(url?: string): string {
  if (!url) return '';
  if (url.startsWith('/src/assets/images/')) return '';
  return url;
}

export function getSlideImageUrl(
  product: Pick<StoryProduct, 'imageUrl' | 'slideImages'>,
  slideNumber: 1 | 2 | 3
): string {
  const slideImages = product.slideImages;
  const hasAnyPerSlide = Boolean(
    slideImages &&
      ([1, 2, 3] as const).some((n) => Boolean(slideImages[n]?.trim()))
  );
  if (hasAnyPerSlide) {
    return slideImages?.[slideNumber]?.trim() ?? '';
  }
  return product.imageUrl?.trim() ?? '';
}

export const DEFAULT_SLIDE_TRANSFORM: SlideImageTransform = {
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  brightness: 100,
  contrast: 100,
  radius: 14,
  saturation: 100,
  warmth: 0,
  vignette: 0,
  lightIntensity: 0,
  lightAngle: 'top-right',
  lightColor: '#FFF4DC',
  shadowBlur: 0,
  shadowOpacity: 32,
  shadowColor: '#1A120B',
  shadowOffsetY: 12,
  photoShape: 'auto',
  photoBorder: 'thin',
};

export function resolveSlideTransform(
  t?: Partial<SlideImageTransform>
): SlideImageTransform {
  return {
    ...DEFAULT_SLIDE_TRANSFORM,
    ...(t ?? {}),
  };
}

export function createDefaultSlideTransforms(): SlideTransformMap {
  return {
    1: { ...DEFAULT_SLIDE_TRANSFORM },
    2: { ...DEFAULT_SLIDE_TRANSFORM },
    3: { ...DEFAULT_SLIDE_TRANSFORM },
  };
}

export function createBlankStoryProduct(): StoryProduct {
  return {
    category: 'cake',
    name: '',
    subtitle: '',
    freshnessNote: '',
    imageUrl: '',
    slideImages: {},
    slideTransforms: createDefaultSlideTransforms(),
    price: '',
    originalPrice: '',
    unitLabel: '',
    priceNote: '',
    showSpecs: false,
    specs: [],
    buyUrl: '',
    linkStickerLabel: 'سفارش آنلاین',
    ctaHeadline: '',
    ctaSubtext: '',
    showQrCode: false,
    shopName: 'شیرینی یاس',
    shopHandle: '@shiriniiyas',
    deliveryNote: '',
    showBrandSignature: true,
    showEmeraldGem: true,
    brandPosition: 'top',
    storyFrameStyle: 'single',
    stickers: [],
    slideGradients: createDefaultSlideGradients(),
    colorMood: 'contrast',
    visualStyle: 'editorial',
    autoColorMatch: true,
    selectedColorHex: '#174C3C',
    secondaryColorHex: '#B8794B',
  };
}

export interface PhotoLightingPreset {
  id: string;
  label: string;
  patch: Partial<SlideImageTransform>;
}

export const PHOTO_LIGHTING_PRESETS: PhotoLightingPreset[] = [
  {
    id: 'natural',
    label: 'طبیعی',
    patch: {
      brightness: 100,
      contrast: 100,
      saturation: 100,
      warmth: 0,
      vignette: 0,
      lightIntensity: 0,
      shadowBlur: 0,
      shadowOpacity: 30,
      shadowOffsetY: 10,
    },
  },
  {
    id: 'golden-bakery',
    label: 'نور طلایی قنادی',
    patch: {
      brightness: 105,
      contrast: 106,
      saturation: 116,
      warmth: 22,
      vignette: 18,
      lightIntensity: 32,
      lightAngle: 'top-right',
      lightColor: '#FFE8B6',
      shadowBlur: 18,
      shadowOpacity: 36,
      shadowColor: '#3B2314',
      shadowOffsetY: 12,
    },
  },
  {
    id: 'dramatic-showcase',
    label: 'ویترین دراماتیک',
    patch: {
      brightness: 95,
      contrast: 118,
      saturation: 108,
      warmth: 10,
      vignette: 42,
      lightIntensity: 38,
      lightAngle: 'top-center',
      lightColor: '#FFF3DA',
      shadowBlur: 26,
      shadowOpacity: 52,
      shadowColor: '#120C08',
      shadowOffsetY: 16,
    },
  },
  {
    id: 'bright-editorial',
    label: 'روشن ویترینی',
    patch: {
      brightness: 110,
      contrast: 104,
      saturation: 112,
      warmth: -8,
      vignette: 8,
      lightIntensity: 28,
      lightAngle: 'top-left',
      lightColor: '#FFFFFF',
      shadowBlur: 22,
      shadowOpacity: 28,
      shadowColor: '#174C3C',
      shadowOffsetY: 14,
    },
  },
];

export const DEFAULT_CATEGORIES: CustomCategory[] = [
  { id: 'cake', label: 'کیک و شیرینی', isCustom: false },
  { id: 'bread', label: 'نان و کروسان', isCustom: false },
];

export const CATEGORY_LABELS: Record<string, string> = {
  cake: 'کیک و شیرینی',
  bread: 'نان و کروسان',
};

export function getCategoryLabel(
  categoryId: ProductCategory,
  allCategories: CustomCategory[]
): string {
  const found = allCategories.find((c) => c.id === categoryId);
  return found?.label || CATEGORY_LABELS[categoryId] || categoryId;
}

export const QUICK_SPECS_BY_CATEGORY: Record<
  string,
  Array<{ label: string; value: string }>
> = {
  cake: [
    { label: 'وزن هر برش', value: '۱۸۰ گرم' },
    { label: 'فیلینگ', value: 'کرم پسته دست‌ساز و تمشک' },
    { label: 'میزان شیرینی', value: 'متعادل و کم‌شکر' },
    { label: 'نگهداری', value: 'در یخچال تا ۷۲ ساعت' },
  ],
  bread: [
    { label: 'وزن خالص', value: '۵۰۰ گرم' },
    { label: 'زمان تخمیر', value: '۲۴ ساعته طبیعی' },
    { label: 'نوع آرد', value: 'گندم کامل و چاودار' },
    { label: 'ماده اصلی', value: 'کره حیوانی فرانسوی' },
  ],
  default: [
    { label: 'وزن خالص', value: '۳۰۰ گرم' },
    { label: 'تولید', value: 'پخت تازه روزانه' },
    { label: 'مواد اولیه', value: 'طبیعی و دست‌ساز' },
    { label: 'بسته‌بندی', value: 'مناسب هدیه و ارسال' },
  ],
};

export function getQuickSpecsForCategory(category: ProductCategory) {
  return QUICK_SPECS_BY_CATEGORY[category] ?? QUICK_SPECS_BY_CATEGORY.default;
}

export const CATEGORY_PRESETS: CategoryPreset[] = [];

export const BAKERY_SUGGESTIONS: BakerySuggestion[] = [];

export function createEmptySpec(): ProductSpec {
  return {
    id: `spec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label: '',
    value: '',
  };
}
