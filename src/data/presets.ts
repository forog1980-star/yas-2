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
  fullFrame: false,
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
    selectedColorHex: '#8C2D52',
    secondaryColorHex: '#C48F36',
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
      shadowColor: '#8C2D52',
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

export const BAKERY_SUGGESTIONS: BakerySuggestion[] = [
  {
    id: 'yas-sugg-napoleon',
    category: 'cake',
    title: 'شیرینی تر فرانسوی و ناپلئونی',
    bestTime: 'عصرانه · ۴ تا ۷ عصر',
    slide1Tip: 'عکس نزدیک از لایه‌های ترد ناپلئونی و خامه تازه با نور طلایی قنادی',
    slide2Tip: 'نمایش قیمت هر کیلو با تخفیف ویژه سفارش روزانه',
    slide3Tip: 'دعوت به ثبت سفارش برای دورهمی عصرانه با ارسال سریع',
    customProduct: {
      name: 'شیرینی تر فرانسوی و ناپلئونی',
      price: '485000',
      originalPrice: '540000',
      unitLabel: 'هر کیلوگرم · پخت تازه روزانه',
      ctaHeadline: 'شیرینی تازه عصرانه‌تان همین حالا آماده است',
      ctaSubtext: 'ارسال خنک و سریع با بسته‌بندی ویژه شیرینی یاس',
    },
  },
  {
    id: 'yas-sugg-pistachio-cake',
    category: 'cake',
    title: 'کیک پسته و تمشک ویترینی',
    bestTime: 'ظهر و عصر · ۱۲ تا ۶ عصر',
    slide1Tip: 'قاب طاقی یا کامل از بافت اسفنجی پسته و لایه تمشک سرخ',
    slide2Tip: 'ذکر وزن هر اسلایس و کم‌شکر بودن فیلینگ کرم پسته دست‌ساز',
    slide3Tip: 'دکمه سفارش آنلاین برشی یا کیک کامل مجلسی',
    customProduct: {
      name: 'کیک پسته و تمشک دست‌ساز',
      price: '185000',
      unitLabel: 'هر اسلایس ۱۸۰ گرمی',
      ctaHeadline: 'طعم لطیف پسته و تمشک تازه را امتحان کنید',
      ctaSubtext: 'موجود در ویترین امروز شیرینی یاس · تعداد محدود',
    },
  },
  {
    id: 'yas-sugg-dry-pastry',
    category: 'cake',
    title: 'جعبه شیرینی خشک کره‌ای و نخودچی',
    bestTime: 'صبح و پنجشنبه‌ها · ۹ صبح تا ۲ ظهر',
    slide1Tip: 'نمای بالا از چیدمان منظم شیرینی‌های کره‌ای در جعبه هدیه',
    slide2Tip: 'شفاف‌سازی قیمت جعبه ۷۵۰ گرمی و استفاده از کره حیوانی خالص',
    slide3Tip: 'لینک مستقیم رزرو جعبه مهمانی و عیدی',
    customProduct: {
      name: 'شیرینی خشک کره‌ای و نخودچی اعلا',
      price: '420000',
      unitLabel: 'جعبه هدیه ۷۵۰ گرمی',
      ctaHeadline: 'گزینه‌ای اصیل و خوش‌عطر برای پذیرایی و هدیه',
      ctaSubtext: 'پخت با کره حیوانی و پسته تازه رفسنجان',
    },
  },
  {
    id: 'yas-sugg-fruit-tart',
    category: 'cake',
    title: 'تارت میوه فصل با کرم وانیل',
    bestTime: 'بعدازظهر · ۳ تا ۶ عصر',
    slide1Tip: 'نورپردازی روشن ویترینی برای درخشش میوه‌های تازه روی تارت',
    slide2Tip: 'نمایش قیمت هر عدد تارت تک‌نفره یا پک ۴ عددی',
    slide3Tip: 'دعوت به ثبت سفارش آنلاین قبل از اتمام موجودی روز',
    customProduct: {
      name: 'تارت میوه فصل و کرم پاتیسیر',
      price: '145000',
      unitLabel: 'هر عدد تک‌نفره تازه',
      ctaHeadline: 'تارت ترد با کرم وانیل و میوه‌های روز',
      ctaSubtext: 'سفارش آنلاین مستقیم از کارگاه شیرینی یاس',
    },
  },
  {
    id: 'yas-sugg-croissant',
    category: 'bread',
    title: 'کروسان کره‌ای داغ صبحگاهی',
    bestTime: 'صبحانه · ۸ تا ۱۱ صبح',
    slide1Tip: 'نمایش بافت لایه‌لایه و طلایی کروسان تازه خارج‌شده از فر',
    slide2Tip: 'قیمت شفاف هر عدد و اشاره به کره فرانسوی ۸۲ درصد',
    slide3Tip: 'دکمه سفارش صبحانه گرم با تحویل فوری',
    customProduct: {
      name: 'کروسان کره‌ای فرانسوی داغ',
      price: '125000',
      unitLabel: 'هر عدد · پخت ۸ صبح',
      ctaHeadline: 'عطر کروسان داغ و کره‌ای در صبح امروز',
      ctaSubtext: 'ترد، لایه‌لایه و تازه از تنور شیرینی یاس',
    },
  },
  {
    id: 'yas-sugg-sourdough',
    category: 'bread',
    title: 'نان ساوردو دست‌پز خمیرترش',
    bestTime: 'صبح و عصر · ۱۰ صبح و ۵ عصر',
    slide1Tip: 'کادر کلاسیک با نمایش پوسته برشته و بافت حفره‌دار نان',
    slide2Tip: 'تأکید بر تخمیر ۲۴ ساعته طبیعی بدون افزودنی و قیمت هر قرص',
    slide3Tip: 'رزرو آنلاین پخت نوبت عصر برای تحویل گرم',
    customProduct: {
      name: 'نان ساوردو خمیرترش طبیعی',
      price: '165000',
      unitLabel: 'هر قرص ۵۰۰ گرمی',
      ctaHeadline: 'نان سالم با تخمیر ۲۴ ساعته طبیعی رزرو کنید',
      ctaSubtext: 'پخت محدود روزانه در دو نوبت صبح و عصر',
    },
  },
];

export function createEmptySpec(): ProductSpec {
  return {
    id: `spec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label: '',
    value: '',
  };
}
