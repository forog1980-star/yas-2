export type BuiltInCategory = 'cake' | 'bread';
export type ProductCategory = string;

export interface CustomCategory {
  id: string;
  label: string;
  isCustom?: boolean;
}

export type ColorMood = 'contrast' | 'soft' | 'deep';

export type VisualStyle = 'editorial' | 'bold' | 'minimal';

export type BrandPosition = 'top' | 'bottom';

export type GradientType = 'linear' | 'radial';

export type LightDirection = 'top-right' | 'top-left' | 'top-center' | 'center' | 'bottom';

export type GlowPosition = 'top-right' | 'top-left' | 'center' | 'bottom';

export type StoryFrameStyle = 'single' | 'double' | 'bold' | 'dashed' | 'none';

export type PhotoShape = 'auto' | 'square' | 'rectangle' | 'portrait' | 'arch' | 'circle';

export type PhotoBorderStyle = 'thin' | 'thick' | 'double' | 'none';

export interface SlideGradientConfig {
  enabled: boolean;
  type: GradientType;
  angle: number; // 0..360 deg
  startColor: string;
  midColor: string;
  useMidColor: boolean;
  endColor: string;
  midpoint: number; // 15..85 (%)
  softGlow: boolean;
  glowColor?: string;
  glowIntensity?: number; // 0..85 (%)
  glowPosition?: GlowPosition;
  bgVignette?: number; // 0..65 (%)
}

export type SlideGradientMap = Record<1 | 2 | 3, SlideGradientConfig>;

export type StickerKind =
  | 'yas-logo'
  | 'yas-logo-vector'
  | 'yas-fa-wordmark'
  | 'yas-en-crest'
  | 'yas-en-monogram'
  | 'cake-slice'
  | 'macaron-pair'
  | 'croissant'
  | 'sourdough-loaf'
  | 'wheat-sheaf';

export type StickerSlideScope = 'all' | 1 | 2 | 3;

export interface DecorativeStickerItem {
  id: string;
  kind: StickerKind;
  enabled: boolean;
  slides: StickerSlideScope;
  x: number; // 8 to 92 (% from left)
  y: number; // 8 to 92 (% from top)
  scale: number; // 0.4 to 4.0
  rotation: number; // -45 to 45 deg
  opacity: number; // 20 to 100 (%)
}

export interface SlideImageTransform {
  zoom: number; // 1 to 2.0
  offsetX: number; // -40 to 40 (%)
  offsetY: number; // -40 to 40 (%)
  brightness: number; // 70 to 135 (%)
  contrast: number; // 75 to 135 (%)
  radius: number; // 0 to 36 (px visual scale)
  saturation: number; // 40 to 170 (%)
  warmth: number; // -30 to 45
  vignette: number; // 0 to 75 (%)
  lightIntensity: number; // 0 to 80 (%)
  lightAngle: LightDirection;
  lightColor: string;
  shadowBlur: number; // 0 to 48
  shadowOpacity: number; // 0 to 80 (%)
  shadowColor: string;
  shadowOffsetY: number; // -18 to 32
  photoShape?: PhotoShape;
  photoBorder?: PhotoBorderStyle;
  fullFrame?: boolean;
}

export type SlideTransformMap = Record<1 | 2 | 3, SlideImageTransform>;

export type SlideImageMap = Partial<Record<1 | 2 | 3, string>>;

export interface ProductSpec {
  id: string;
  label: string;
  value: string;
}

export interface StoryProduct {
  category: ProductCategory;
  name: string;
  subtitle: string;
  freshnessNote: string;
  imageUrl: string;
  slideImages?: SlideImageMap;
  slideTransforms: SlideTransformMap;
  price: string; // clean English digits string e.g. "165000"
  originalPrice: string; // optional clean English digits string
  unitLabel: string;
  priceNote: string;
  showSpecs: boolean;
  specs: ProductSpec[];
  buyUrl: string;
  linkStickerLabel: string;
  ctaHeadline: string;
  ctaSubtext: string;
  showQrCode: boolean;
  shopName: string;
  shopHandle: string;
  deliveryNote: string;
  brandLogoUrl?: string;
  brandLogoVectorSvg?: string;
  showBrandSignature: boolean;
  showEmeraldGem: boolean;
  brandPosition: BrandPosition;
  storyFrameStyle?: StoryFrameStyle;
  stickers: DecorativeStickerItem[];
  slideGradients: SlideGradientMap;
  colorMood: ColorMood;
  visualStyle: VisualStyle;
  autoColorMatch: boolean;
  selectedColorHex: string;
  secondaryColorHex: string;
}

export interface ExtractedPalette {
  dominant: string;
  secondary: string;
  swatches: string[];
}

export interface ComputedSlideTheme {
  bgStart: string;
  bgMid?: string;
  bgEnd: string;
  gradientType: GradientType;
  gradientAngle: number;
  gradientMidpoint: number;
  softGlow: boolean;
  glowColor: string;
  glowIntensity: number;
  glowPosition: GlowPosition;
  bgVignette: number;
  surface: string;
  surfaceStrong: string;
  border: string;
  frameBorder: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  accentText: string;
  isDark: boolean;
}

export interface ComputedStoryPalette {
  slide1: ComputedSlideTheme;
  slide2: ComputedSlideTheme;
  slide3: ComputedSlideTheme;
}

export interface CategoryPreset {
  id: string;
  category: ProductCategory;
  categoryTitle: string;
  shortLabel: string;
  data: Omit<
    StoryProduct,
    | 'shopName'
    | 'shopHandle'
    | 'deliveryNote'
    | 'showBrandSignature'
    | 'showEmeraldGem'
    | 'brandPosition'
    | 'storyFrameStyle'
    | 'stickers'
    | 'slideGradients'
  >;
}

export interface BakerySuggestion {
  id: string;
  category: ProductCategory;
  title: string;
  bestTime: string;
  slide1Tip: string;
  slide2Tip: string;
  slide3Tip: string;
  presetId?: string;
  isCustom?: boolean;
  customProduct?: {
    name: string;
    price: string;
    originalPrice?: string;
    unitLabel?: string;
    ctaHeadline?: string;
    ctaSubtext?: string;
    imageUrl?: string;
  };
}

export interface LayerVisibilityConfig {
  background: boolean;
  frame: boolean;
  brand: boolean;
  photo: boolean;
  stickers: boolean;
  text: boolean;
  priceOrButton: boolean;
}
