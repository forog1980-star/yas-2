import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Download,
  Eye,
  Layers,
  Maximize2,
  Menu,
  Play,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  BAKERY_SUGGESTIONS,
  DEFAULT_CATEGORIES,
  DEFAULT_SLIDE_TRANSFORM,
  createBlankStoryProduct,
  createDefaultSlideTransforms,
  getSlideImageUrl,
  resolvePresetImageUrl,
  resolveSlideTransform,
} from './data/presets';
import {
  BakerySuggestion,
  ColorMood,
  CustomCategory,
  ExtractedPalette,
  StoryProduct,
} from './types/story';
import {
  DEFAULT_SLIDE_GRADIENT,
  buildStoryPalette,
  createDefaultSlideGradients,
  extractPaletteFromImage,
  getSlideTheme,
} from './utils/colorExtractor';
import { downloadAllSlidesPng, downloadSlidePng } from './utils/canvasExporter';
import { EditorPanel, EditorTab } from './components/EditorPanel';
import { ImageSettingsView } from './components/ImageSettingsView';
import { ResponsiveSlideFrame } from './components/ResponsiveSlideFrame';
import { SingleSlidePreviewModal } from './components/SingleSlidePreviewModal';
import { StoryPlayerModal } from './components/StoryPlayerModal';
import { SuggestionsDrawer } from './components/SuggestionsDrawer';
import { EditableLayersDrawer } from './components/EditableLayersDrawer';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { toPersianDigits } from './utils/persian';
import { createDefaultStickers, isValidStickerKind } from './utils/stickerVectors';
import { EmeraldGem } from './components/EmeraldGem';

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('File read failed'));
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawDataUrl) {
        reject(new Error('Empty image'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 1280;
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawDataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const mime =
            file.type === 'image/png' && file.size < 320_000
              ? 'image/png'
              : 'image/jpeg';
          resolve(canvas.toDataURL(mime, 0.86));
        } catch {
          resolve(rawDataUrl);
        }
      };
      img.onerror = () => resolve(rawDataUrl);
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

const STORAGE_KEY = 'bakery_story_studio_v6';
const LEGACY_STORAGE_KEYS = [
  'bakery_story_studio_v5',
  'bakery_story_studio_v4',
  'bakery_story_studio_v3',
];
const CATEGORIES_STORAGE_KEY = 'bakery_story_categories_v1';
const SUGGESTIONS_STORAGE_KEY = 'bakery_story_suggestions_v2';
const LEGACY_SUGGESTIONS_KEY = 'bakery_story_suggestions_v1';

const DEFAULT_EXTRACTED_PALETTE: ExtractedPalette = {
  dominant: '#8C2D52',
  secondary: '#C48F36',
  swatches: ['#8C2D52', '#C48F36', '#E57A9B', '#4A2535', '#E8C5A0'],
};

const VALID_MOODS: ColorMood[] = ['contrast', 'soft', 'deep'];

function purgeLegacyStorage() {
  try {
    LEGACY_STORAGE_KEYS.forEach((k) => localStorage.removeItem(k));
    localStorage.removeItem(LEGACY_SUGGESTIONS_KEY);
  } catch {
    // Ignore storage cleanup errors
  }
}

function getInitialCategories(): CustomCategory[] {
  try {
    const raw = localStorage.getItem(CATEGORIES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CustomCategory[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        const customOnly = parsed.filter((c) => c.isCustom && c.label?.trim());
        return [...DEFAULT_CATEGORIES, ...customOnly];
      }
    }
  } catch {
    // Ignore read errors
  }
  return DEFAULT_CATEGORIES;
}

function getInitialSuggestions(): BakerySuggestion[] {
  purgeLegacyStorage();
  try {
    const raw = localStorage.getItem(SUGGESTIONS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as BakerySuggestion[];
      if (Array.isArray(parsed)) {
        const customOnly = parsed.filter((s) => s.isCustom && s.title?.trim());
        return [...customOnly, ...BAKERY_SUGGESTIONS];
      }
    }
  } catch {
    // Ignore read errors
  }
  return [...BAKERY_SUGGESTIONS];
}

function getInitialProduct(): StoryProduct {
  purgeLegacyStorage();
  const blank = createBlankStoryProduct();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoryProduct>;
      if (parsed && typeof parsed.name === 'string') {
        const mood: ColorMood =
          parsed.colorMood && VALID_MOODS.includes(parsed.colorMood)
            ? parsed.colorMood
            : 'contrast';
        const transforms = parsed.slideTransforms
          ? {
              1: { ...DEFAULT_SLIDE_TRANSFORM, ...parsed.slideTransforms[1] },
              2: { ...DEFAULT_SLIDE_TRANSFORM, ...parsed.slideTransforms[2] },
              3: { ...DEFAULT_SLIDE_TRANSFORM, ...parsed.slideTransforms[3] },
            }
          : createDefaultSlideTransforms();

        const gradients = parsed.slideGradients
          ? {
              1: { ...DEFAULT_SLIDE_GRADIENT, ...parsed.slideGradients[1] },
              2: { ...DEFAULT_SLIDE_GRADIENT, ...parsed.slideGradients[2] },
              3: { ...DEFAULT_SLIDE_GRADIENT, ...parsed.slideGradients[3] },
            }
          : createDefaultSlideGradients();

        const cleanSlideImages: Partial<Record<1 | 2 | 3, string>> = {};
        if (parsed.slideImages) {
          ([1, 2, 3] as const).forEach((sNum) => {
            const val = parsed.slideImages?.[sNum];
            if (typeof val === 'string' && val.trim() && !val.startsWith('blob:')) {
              const resolved = resolvePresetImageUrl(val);
              if (resolved) cleanSlideImages[sNum] = resolved;
            }
          });
        }

        const cleanStickers = Array.isArray(parsed.stickers)
          ? parsed.stickers.filter((s) => s && isValidStickerKind(s.kind))
          : createDefaultStickers();

        const migratedShopName =
          !parsed.shopName || parsed.shopName === 'کافه بیکری زمرد'
            ? 'شیرینی یاس'
            : parsed.shopName;
        const migratedCategory =
          parsed.category === 'hot-drink' || parsed.category === 'cold-drink'
            ? 'cake'
            : parsed.category || 'cake';
        const resolvedImg =
          parsed.imageUrl && !parsed.imageUrl.startsWith('blob:')
            ? resolvePresetImageUrl(parsed.imageUrl)
            : '';
        const migratedPrimary =
          !resolvedImg &&
          (!parsed.selectedColorHex ||
            parsed.selectedColorHex.toUpperCase() === '#174C3C')
            ? '#8C2D52'
            : parsed.selectedColorHex || '#8C2D52';
        const migratedSecondary =
          !resolvedImg &&
          (!parsed.secondaryColorHex ||
            parsed.secondaryColorHex.toUpperCase() === '#B8794B')
            ? '#C48F36'
            : parsed.secondaryColorHex || '#C48F36';

        return {
          ...blank,
          ...parsed,
          shopName: migratedShopName,
          category: migratedCategory,
          selectedColorHex: migratedPrimary,
          secondaryColorHex: migratedSecondary,
          colorMood: mood,
          slideTransforms: transforms,
          slideGradients: gradients,
          slideImages: cleanSlideImages,
          stickers: cleanStickers,
          showSpecs: Boolean(parsed.showSpecs),
          showQrCode: Boolean(parsed.showQrCode),
          imageUrl: resolvedImg,
        };
      }
    }
  } catch {
    // Ignore storage read errors
  }

  return blank;
}

export default function App() {
  const [product, setProduct] = useState<StoryProduct>(getInitialProduct);
  const [categories, setCategories] = useState<CustomCategory[]>(getInitialCategories);
  const [suggestions, setSuggestions] = useState<BakerySuggestion[]>(getInitialSuggestions);
  const [activeView, setActiveView] = useState<'story' | 'image-settings'>('story');
  const [activeTab, setActiveTab] = useState<EditorTab>('intro');
  const [extractedPalette, setExtractedPalette] = useState<ExtractedPalette>(
    DEFAULT_EXTRACTED_PALETTE
  );
  const [isExtractingColor, setIsExtractingColor] = useState(false);
  const [downloadingTarget, setDownloadingTarget] = useState<
    null | 'all' | 1 | 2 | 3
  >(null);
  const [playerState, setPlayerState] = useState<{
    open: boolean;
    initialSlide: 1 | 2 | 3;
  }>({ open: false, initialSlide: 1 });
  const [singlePreviewSlide, setSinglePreviewSlide] = useState<1 | 2 | 3 | null>(
    null
  );
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [layersOpen, setLayersOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  type OverlayKind = 'none' | 'suggestions' | 'layers' | 'player' | 'single-preview';
  interface NavStepSnapshot {
    view: 'story' | 'image-settings';
    tab: EditorTab;
    overlay: OverlayKind;
    singleSlide?: 1 | 2 | 3 | null;
    playerSlide?: 1 | 2 | 3;
  }

  const [navHistory, setNavHistory] = useState<NavStepSnapshot[]>([]);

  const getCurrentNavSnapshot = useCallback((): NavStepSnapshot => {
    const overlay: OverlayKind = layersOpen
      ? 'layers'
      : suggestionsOpen
      ? 'suggestions'
      : playerState.open
      ? 'player'
      : singlePreviewSlide !== null
      ? 'single-preview'
      : 'none';
    return {
      view: activeView,
      tab: activeTab,
      overlay,
      singleSlide: singlePreviewSlide,
      playerSlide: playerState.initialSlide,
    };
  }, [
    activeTab,
    activeView,
    layersOpen,
    playerState.initialSlide,
    playerState.open,
    singlePreviewSlide,
    suggestionsOpen,
  ]);

  const applyNavSnapshot = useCallback((snap: NavStepSnapshot) => {
    setActiveView(snap.view);
    setActiveTab(snap.tab);
    setSuggestionsOpen(snap.overlay === 'suggestions');
    setLayersOpen(snap.overlay === 'layers');
    setPlayerState((prev) => ({
      open: snap.overlay === 'player',
      initialSlide: snap.playerSlide ?? prev.initialSlide,
    }));
    setSinglePreviewSlide(
      snap.overlay === 'single-preview' ? snap.singleSlide ?? 1 : null
    );
  }, []);

  const pushCurrentStep = useCallback(() => {
    const cur = getCurrentNavSnapshot();
    setNavHistory((prev) => {
      const last = prev[prev.length - 1];
      if (
        last &&
        last.view === cur.view &&
        last.tab === cur.tab &&
        last.overlay === cur.overlay &&
        last.singleSlide === cur.singleSlide
      ) {
        return prev;
      }
      return [...prev.slice(-29), cur];
    });
  }, [getCurrentNavSnapshot]);

  const navigateToView = useCallback(
    (nextView: 'story' | 'image-settings') => {
      if (
        activeView === nextView &&
        !suggestionsOpen &&
        !layersOpen &&
        !playerState.open &&
        singlePreviewSlide === null
      ) {
        return;
      }
      pushCurrentStep();
      setSuggestionsOpen(false);
      setLayersOpen(false);
      setPlayerState((prev) => ({ ...prev, open: false }));
      setSinglePreviewSlide(null);
      setActiveView(nextView);
    },
    [
      activeView,
      layersOpen,
      playerState.open,
      pushCurrentStep,
      singlePreviewSlide,
      suggestionsOpen,
    ]
  );

  const navigateToTab = useCallback(
    (nextTab: EditorTab) => {
      if (activeView === 'story' && activeTab === nextTab) return;
      pushCurrentStep();
      setActiveView('story');
      setActiveTab(nextTab);
    },
    [activeTab, activeView, pushCurrentStep]
  );

  const openSuggestionsDrawer = useCallback(() => {
    if (suggestionsOpen) return;
    pushCurrentStep();
    setLayersOpen(false);
    setPlayerState((prev) => ({ ...prev, open: false }));
    setSinglePreviewSlide(null);
    setSuggestionsOpen(true);
  }, [pushCurrentStep, suggestionsOpen]);

  const openLayersFromSuggestions = useCallback(() => {
    pushCurrentStep();
    setSuggestionsOpen(false);
    setLayersOpen(true);
  }, [pushCurrentStep]);

  const openLayersDrawer = useCallback(() => {
    if (layersOpen) return;
    pushCurrentStep();
    setSuggestionsOpen(false);
    setPlayerState((prev) => ({ ...prev, open: false }));
    setSinglePreviewSlide(null);
    setLayersOpen(true);
  }, [layersOpen, pushCurrentStep]);

  const openStoryPlayer = useCallback(
    (initialSlide: 1 | 2 | 3 = 1) => {
      pushCurrentStep();
      setSuggestionsOpen(false);
      setLayersOpen(false);
      setSinglePreviewSlide(null);
      setPlayerState({ open: true, initialSlide });
    },
    [pushCurrentStep]
  );

  const openSinglePreview = useCallback(
    (slideNum: 1 | 2 | 3) => {
      pushCurrentStep();
      setSinglePreviewSlide(slideNum);
    },
    [pushCurrentStep]
  );

  const canGoBack =
    navHistory.length > 0 ||
    activeView !== 'story' ||
    activeTab !== 'intro' ||
    suggestionsOpen ||
    layersOpen ||
    playerState.open ||
    singlePreviewSlide !== null;

  const handleGoBackStep = useCallback(() => {
    if (navHistory.length > 0) {
      const previous = navHistory[navHistory.length - 1];
      setNavHistory((prev) => prev.slice(0, -1));
      applyNavSnapshot(previous);
      return;
    }

    if (layersOpen) {
      setLayersOpen(false);
      return;
    }
    if (suggestionsOpen) {
      setSuggestionsOpen(false);
      return;
    }
    if (playerState.open) {
      setPlayerState((prev) => ({ ...prev, open: false }));
      return;
    }
    if (singlePreviewSlide !== null) {
      setSinglePreviewSlide(null);
      return;
    }
    if (activeView === 'image-settings') {
      setActiveView('story');
      return;
    }
    if (activeTab === 'link') {
      setActiveTab('price');
      return;
    }
    if (activeTab === 'price') {
      setActiveTab('intro');
    }
  }, [
    activeTab,
    activeView,
    applyNavSnapshot,
    layersOpen,
    navHistory,
    playerState.open,
    singlePreviewSlide,
    suggestionsOpen,
  ]);

  useEffect(() => {
    try {
      const safeSlideImages: Partial<Record<1 | 2 | 3, string>> = {};
      if (product.slideImages) {
        ([1, 2, 3] as const).forEach((sNum) => {
          const val = product.slideImages?.[sNum];
          if (val && (!val.startsWith('data:') || val.length <= 650_000)) {
            safeSlideImages[sNum] = val;
          }
        });
      }
      const toSave: StoryProduct = {
        ...product,
        imageUrl:
          product.imageUrl.startsWith('data:') && product.imageUrl.length > 750_000
            ? ''
            : product.imageUrl,
        brandLogoUrl:
          product.brandLogoUrl &&
          product.brandLogoUrl.startsWith('data:') &&
          product.brandLogoUrl.length > 450_000
            ? ''
            : product.brandLogoUrl,
        brandLogoVectorSvg:
          product.brandLogoVectorSvg && product.brandLogoVectorSvg.length > 250_000
            ? ''
            : product.brandLogoVectorSvg,
        slideImages: safeSlideImages,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    } catch {
      // Ignore quota errors
    }
  }, [product]);

  useEffect(() => {
    try {
      const customOnly = categories.filter((c) => c.isCustom);
      localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(customOnly));
    } catch {
      // Ignore
    }
  }, [categories]);

  useEffect(() => {
    try {
      const customOnly = suggestions.filter((s) => s.isCustom);
      localStorage.setItem(SUGGESTIONS_STORAGE_KEY, JSON.stringify(customOnly));
    } catch {
      // Ignore
    }
  }, [suggestions]);

  const runColorExtraction = useCallback(
    async (imageUrl: string, applyImmediately: boolean) => {
      if (!imageUrl) return;
      setIsExtractingColor(true);
      const palette = await extractPaletteFromImage(imageUrl);
      setExtractedPalette(palette);
      if (applyImmediately) {
        setProduct((prev) => ({
          ...prev,
          autoColorMatch: true,
          selectedColorHex: palette.dominant,
          secondaryColorHex: palette.secondary,
        }));
      }
      setIsExtractingColor(false);
    },
    []
  );

  useEffect(() => {
    void runColorExtraction(product.imageUrl, product.autoColorMatch);
  }, [product.imageUrl, runColorExtraction, product.autoColorMatch]);

  const storyPalette = useMemo(
    () =>
      buildStoryPalette(
        product.selectedColorHex,
        product.secondaryColorHex,
        product.colorMood,
        product.slideGradients
      ),
    [
      product.selectedColorHex,
      product.secondaryColorHex,
      product.colorMood,
      product.slideGradients,
    ]
  );

  const showToast = useCallback((msg: string) => {
    setFeedbackMessage(msg);
    window.setTimeout(() => {
      setFeedbackMessage((cur) => (cur === msg ? null : cur));
    }, 2600);
  }, []);

  const handleAddCategory = useCallback(
    (label: string) => {
      const clean = label.trim();
      if (!clean) return;
      const newCat: CustomCategory = {
        id: `cat-${Date.now()}`,
        label: clean,
        isCustom: true,
      };
      setCategories((prev) => [...prev, newCat]);
      setProduct((prev) => ({ ...prev, category: newCat.id }));
      showToast(`دسته‌بندی «${clean}» اضافه شد`);
    },
    [showToast]
  );

  const handleDeleteCategory = useCallback(
    (id: string) => {
      setCategories((prev) => prev.filter((c) => c.id !== id || !c.isCustom));
      setProduct((prev) =>
        prev.category === id ? { ...prev, category: 'cake' } : prev
      );
      showToast('دسته‌بندی حذف شد');
    },
    [showToast]
  );

  const handleNewStory = useCallback(() => {
    setProduct((prev) => ({
      ...createBlankStoryProduct(),
      shopName: prev.shopName || 'شیرینی یاس',
      brandLogoUrl: prev.brandLogoUrl,
      brandLogoVectorSvg: prev.brandLogoVectorSvg,
    }));
    setExtractedPalette(DEFAULT_EXTRACTED_PALETTE);
    setActiveTab('intro');
    setActiveView('story');
    setSuggestionsOpen(false);
    setLayersOpen(false);
    setPlayerState((prev) => ({ ...prev, open: false }));
    setSinglePreviewSlide(null);
    setNavHistory([]);
    showToast('صفحه به‌روزرسانی شد؛ نرم‌افزار آماده ساخت اسلاید جدید است');
  }, [showToast]);

  const handleAddSuggestion = useCallback(
    (item: BakerySuggestion) => {
      setSuggestions((prev) => [item, ...prev]);
      showToast(`«${item.title}» به بانک محصولات اضافه شد`);
    },
    [showToast]
  );

  const handleDeleteSuggestion = useCallback(
    (id: string) => {
      setSuggestions((prev) => prev.filter((s) => s.id !== id));
      showToast('مورد از لیست حذف شد');
    },
    [showToast]
  );

  const handleApplySuggestion = useCallback(
    (item: BakerySuggestion) => {
      if (item.customProduct) {
        const cp = item.customProduct;
        setProduct((prev) => ({
          ...prev,
          category: item.category,
          name: cp.name,
          price: cp.price,
          originalPrice: cp.originalPrice ?? '',
          unitLabel: cp.unitLabel ?? '',
          ctaHeadline: cp.ctaHeadline ?? prev.ctaHeadline,
          ctaSubtext: cp.ctaSubtext ?? prev.ctaSubtext,
          imageUrl: cp.imageUrl || prev.imageUrl,
          slideImages: cp.imageUrl
            ? { 1: cp.imageUrl, 2: cp.imageUrl, 3: cp.imageUrl }
            : prev.slideImages,
          slideTransforms: createDefaultSlideTransforms(),
          autoColorMatch: true,
        }));
        navigateToView('story');
        showToast(`محصول «${cp.name}» در استوری‌ساز بارگذاری شد`);
      }
    },
    [navigateToView, showToast]
  );

  const handleImageFileSelected = useCallback(
    (file: File, targetSlide: 'all' | 1 | 2 | 3 = 'all') => {
      void compressImageFile(file)
        .then((dataUrl) => {
          if (targetSlide === 'all') {
            setProduct((prev) => ({
              ...prev,
              imageUrl: dataUrl,
              slideImages: {
                1: dataUrl,
                2: dataUrl,
                3: dataUrl,
              },
              slideTransforms: createDefaultSlideTransforms(),
              slideGradients: createDefaultSlideGradients(),
              autoColorMatch: true,
            }));
            showToast('عکس جدید برای هر ۳ اسلاید بارگذاری شد و پس‌زمینه هماهنگ شد');
          } else {
            let syncedBackground = false;
            setProduct((prev) => {
              const isFirstPhoto = !prev.imageUrl.trim();
              const prev1 = getSlideImageUrl(prev, 1);
              const prev2 = getSlideImageUrl(prev, 2);
              const prev3 = getSlideImageUrl(prev, 3);
              const nextSlideImages: Partial<Record<1 | 2 | 3, string>> = {};
              if (targetSlide === 1) nextSlideImages[1] = dataUrl;
              else if (prev1) nextSlideImages[1] = prev1;

              if (targetSlide === 2) nextSlideImages[2] = dataUrl;
              else if (prev2) nextSlideImages[2] = prev2;

              if (targetSlide === 3) nextSlideImages[3] = dataUrl;
              else if (prev3) nextSlideImages[3] = prev3;

              const shouldSyncPalette = isFirstPhoto || targetSlide === 1;
              syncedBackground = shouldSyncPalette;

              const curT = resolveSlideTransform(prev.slideTransforms?.[targetSlide]);
              return {
                ...prev,
                imageUrl: shouldSyncPalette ? dataUrl : prev.imageUrl,
                slideImages: nextSlideImages,
                slideTransforms: {
                  ...prev.slideTransforms,
                  [targetSlide]: {
                    ...curT,
                    zoom: 1,
                    offsetX: 0,
                    offsetY: 0,
                  },
                },
                slideGradients: isFirstPhoto
                  ? createDefaultSlideGradients()
                  : prev.slideGradients,
                autoColorMatch: shouldSyncPalette ? true : prev.autoColorMatch,
              };
            });
            showToast(
              syncedBackground
                ? `عکس اسلاید ${toPersianDigits(targetSlide)} ثبت شد و رنگ پس‌زمینه خودکار همگام شد`
                : `عکس اختصاصی اسلاید ${toPersianDigits(targetSlide)} با موفقیت بارگذاری شد`
            );
          }
        })
        .catch(() => {
          showToast('خطا در خواندن فایل تصویر. لطفاً دوباره امتحان کنید.');
        });
    },
    [showToast]
  );

  const handleClearSlideImage = useCallback(
    (slideNum: 1 | 2 | 3) => {
      setProduct((prev) => {
        const nextImages: Partial<Record<1 | 2 | 3, string>> = {
          ...(prev.slideImages ?? {}),
        };
        delete nextImages[slideNum];
        const remaining =
          nextImages[1] || nextImages[2] || nextImages[3] || '';
        return {
          ...prev,
          imageUrl: remaining,
          slideImages: nextImages,
        };
      });
      showToast(`تصویر اسلاید ${toPersianDigits(slideNum)} حذف شد`);
    },
    [showToast]
  );

  const handleSyncSlideImageToAll = useCallback(
    (slideNum: 1 | 2 | 3) => {
      setProduct((prev) => {
        const chosen = getSlideImageUrl(prev, slideNum);
        if (!chosen) return prev;
        return {
          ...prev,
          imageUrl: chosen,
          slideImages: {
            1: chosen,
            2: chosen,
            3: chosen,
          },
          autoColorMatch: true,
        };
      });
      showToast(
        `عکس اسلاید ${toPersianDigits(slideNum)} روی هر ۳ اسلاید اعمال شد`
      );
    },
    [showToast]
  );

  const handleDownloadSingle = async (slideNumber: 1 | 2 | 3) => {
    if (downloadingTarget !== null) return;
    setDownloadingTarget(slideNumber);
    try {
      await downloadSlidePng(slideNumber, product, storyPalette);
      showToast(`اسلاید ${toPersianDigits(slideNumber)} با کیفیت ۱۰۸۰×۱۹۲۰ ذخیره شد`);
    } catch {
      showToast('خطا در ذخیره تصویر. لطفاً دوباره امتحان کنید.');
    } finally {
      setDownloadingTarget(null);
    }
  };

  const handleDownloadAll = async () => {
    if (downloadingTarget !== null) return;
    setDownloadingTarget('all');
    try {
      await downloadAllSlidesPng(product, storyPalette);
      showToast('هر ۳ اسلاید با کیفیت کامل ۱۰۸۰×۱۹۲۰ دانلود شدند');
    } catch {
      showToast('خطا در ذخیره اسلایدها. لطفاً دوباره امتحان کنید.');
    } finally {
      setDownloadingTarget(null);
    }
  };

  const slideMeta: Array<{
    num: 1 | 2 | 3;
    title: string;
    role: string;
    tab: EditorTab;
  }> = [
    { num: 1, title: 'اسلاید ۱ · عکس و نام', role: 'زمینه همرنگ محصول', tab: 'intro' },
    { num: 2, title: 'اسلاید ۲ · قیمت', role: 'زمینه متضاد و خوانا', tab: 'price' },
    { num: 3, title: 'اسلاید ۳ · لینک سفارش', role: 'تنالیته روشن محصول', tab: 'link' },
  ];

  return (
    <div dir="rtl" className="flex min-h-screen flex-col bg-[#FAF4EC] text-[#4A2535]">
      {/* TOP BAR — Full Brand Name Visible, Icon-Only Back Arrow, Settings, Install & Download All */}
      <header className="sticky top-0 z-40 flex h-15 items-center justify-between gap-1.5 border-b border-[#702040] bg-[#8C2D52] px-2.5 text-white shadow-xs sm:h-16 sm:gap-3 sm:px-5 lg:px-8">
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={() => navigateToView('story')}
            className="flex shrink-0 items-center gap-1.5 text-right transition-opacity hover:opacity-90 sm:gap-2"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#E9C877]/80 bg-[#FDF3E4] p-0.5 shadow-xs sm:h-10 sm:w-10">
              <EmeraldGem size={32} logoUrl={product.brandLogoUrl} />
            </div>
            <span className="text-[13.5px] font-extrabold tracking-tight text-white sm:text-base whitespace-nowrap">
              {product.shopName || 'شیرینی یاس'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleGoBackStep}
            disabled={!canGoBack}
            title="بازگشت به مرحله قبل"
            aria-label="بازگشت به مرحله قبل"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-35 sm:h-9 sm:w-9"
          >
            <ArrowRight className="h-4 w-4 shrink-0" />
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          {/* Unified Navigation Dropdown Menu */}
          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className={`flex h-8 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold transition-colors sm:h-9 sm:gap-1.5 sm:px-3 sm:text-xs whitespace-nowrap ${
                menuOpen
                  ? 'border-white bg-white text-[#8C2D52]'
                  : 'border-white/25 bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <Menu className="h-3.5 w-3.5 shrink-0" />
              <span>تنظیمات</span>
              <ChevronDown
                className={`h-3 w-3 shrink-0 transition-transform ${
                  menuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute left-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-xl border border-[#E6D5C8] bg-white py-1.5 text-[#4A2535] shadow-xl"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    navigateToView('story');
                  }}
                  className={`flex w-full items-center gap-2.5 px-3.5 py-2.5 text-right text-xs font-semibold transition-colors ${
                    activeView === 'story'
                      ? 'bg-[#F6E2EA] text-[#8C2D52]'
                      : 'hover:bg-[#FAF4EC]'
                  }`}
                >
                  <Sparkles className="h-4 w-4 shrink-0 text-[#8C2D52]" />
                  <span>صفحه اصلی استوری‌ساز</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    navigateToView('image-settings');
                  }}
                  className={`flex w-full items-center gap-2.5 px-3.5 py-2.5 text-right text-xs font-semibold transition-colors ${
                    activeView === 'image-settings'
                      ? 'bg-[#F6E2EA] text-[#8C2D52]'
                      : 'hover:bg-[#FAF4EC]'
                  }`}
                >
                  <SlidersHorizontal className="h-4 w-4 shrink-0 text-[#8C2D52]" />
                  <span>تنظیمات تصویر، لوگو و وکتور</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    openStoryPlayer(1);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-right text-xs font-semibold transition-colors hover:bg-[#FAF4EC]"
                >
                  <Play className="h-4 w-4 shrink-0 text-[#C48F36]" />
                  <span>پخش خودکار استوری</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    openSuggestionsDrawer();
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-right text-xs font-semibold transition-colors hover:bg-[#FAF4EC]"
                >
                  <Eye className="h-4 w-4 shrink-0 text-[#8C2D52]" />
                  <span>پیشنهاد محتوا و محصولات</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    openLayersDrawer();
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-right text-xs font-semibold transition-colors hover:bg-[#FAF4EC]"
                >
                  <Layers className="h-4 w-4 shrink-0 text-[#8C2D52]" />
                  <span>ویرایشگر لایه‌ها و خروجی SVG</span>
                </button>

                <div className="my-1 border-t border-[#EADCD1]" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    handleNewStory();
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-right text-xs font-semibold text-[#8A5A1A] transition-colors hover:bg-[#FAF4EC]"
                >
                  <RotateCcw className="h-4 w-4 shrink-0 text-[#C48F36]" />
                  <span>اسلاید جدید (به‌روزرسانی و صفر کردن)</span>
                </button>
              </div>
            )}
          </div>

          <PWAInstallButton variant="header" />

          <button
            type="button"
            onClick={handleDownloadAll}
            disabled={downloadingTarget !== null}
            className="flex h-8 items-center gap-1 rounded-lg bg-white px-2 text-[11px] font-bold text-[#8C2D52] shadow-xs transition-colors hover:bg-[#F6E2EA] disabled:opacity-60 sm:h-9 sm:gap-1.5 sm:px-3.5 sm:text-xs whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5 shrink-0" />
            <span>{downloadingTarget === 'all' ? 'در حال ساخت...' : 'دانلود کل'}</span>
          </button>
        </div>
      </header>

      {/* MAIN STUDIO WORKSPACE */}
      {activeView === 'image-settings' ? (
        <ImageSettingsView
          product={product}
          onChange={setProduct}
          palette={storyPalette}
          extractedPalette={extractedPalette}
          isExtractingColor={isExtractingColor}
          onImageFileSelected={handleImageFileSelected}
          onClearSlideImage={handleClearSlideImage}
          onSyncSlideImageToAll={handleSyncSlideImageToAll}
          onReExtractColor={() => void runColorExtraction(product.imageUrl, true)}
          onDownloadSlide={handleDownloadSingle}
          downloadingTarget={downloadingTarget}
          onNotify={showToast}
        />
      ) : (
        <main
          id="studio"
          className="flex flex-1 flex-col lg:h-[calc(100dvh-4rem)] lg:flex-row lg:overflow-hidden"
        >
          <section className="w-full shrink-0 lg:h-full lg:w-[375px] xl:w-[395px]">
            <EditorPanel
              activeTab={activeTab}
              onTabChange={navigateToTab}
              product={product}
              onChange={setProduct}
              categories={categories}
              onAddCategory={handleAddCategory}
              onDeleteCategory={handleDeleteCategory}
              onImageFileSelected={handleImageFileSelected}
              onOpenImageSettings={() => navigateToView('image-settings')}
              onNewStory={handleNewStory}
            />
          </section>

          <section className="flex min-h-0 flex-1 flex-col justify-between overflow-y-auto px-5 py-4 lg:overflow-hidden lg:px-7 xl:px-9">
            <div
              id="presets"
              className="mb-3 flex shrink-0 flex-col gap-3 border-b border-[#EADCD1] pb-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <h1 className="text-base font-extrabold tracking-tight text-[#4A2535] text-balance sm:text-lg">
                  استوری سه‌اسلایده محصول
                </h1>
                <p className="mt-0.5 text-[11px] text-[#856371]">
                  با بارگذاری اولین عکس، پس‌زمینه اسلایدها خودکار با رنگ تصویر هماهنگ می‌شود · پس از آن می‌توانید هر تغییری اعمال کنید
                </p>
              </div>

              <button
                type="button"
                onClick={handleNewStory}
                className="flex h-8 shrink-0 items-center gap-1.5 self-start rounded-lg bg-[#C48F36] px-3 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#A87624] sm:self-auto whitespace-nowrap"
              >
                <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                <span>شروع اسلاید جدید (رفرش)</span>
              </button>
            </div>

            <div className="flex min-h-0 flex-1 items-center justify-center py-1">
              <div className="grid w-full max-w-[1040px] grid-cols-1 gap-5 sm:grid-cols-3 lg:gap-6">
                {slideMeta.map((slide) => {
                  const isFullFrame = Boolean(
                    product.slideTransforms?.[slide.num]?.fullFrame
                  );
                  return (
                  <div key={slide.num} className="flex flex-col items-center gap-2.5">
                    <div className="w-full max-w-[min(290px,calc((100dvh-18rem)*9/16))] min-w-[145px] space-y-2.5">
                      <div className="flex items-center justify-between gap-1.5 px-0.5">
                        <button
                          type="button"
                          onClick={() => navigateToTab(slide.tab)}
                          className="min-w-0 text-right transition-colors hover:text-[#8C2D52]"
                        >
                          <span className="block truncate text-xs font-bold text-[#4A2535]">
                            {slide.title}
                          </span>
                          <span className="block truncate text-[10.5px] text-[#856371]">
                            {isFullFrame ? 'عکس تمام‌صفحه با سایه متن' : slide.role}
                          </span>
                        </button>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setProduct((prev) => {
                                const curT = resolveSlideTransform(
                                  prev.slideTransforms?.[slide.num]
                                );
                                return {
                                  ...prev,
                                  slideTransforms: {
                                    ...prev.slideTransforms,
                                    [slide.num]: {
                                      ...curT,
                                      fullFrame: !curT.fullFrame,
                                    },
                                  },
                                };
                              })
                            }
                            title="تغییر حالت عکس تمام‌صفحه (فول‌فریم بدون قاب)"
                            className={`flex h-7 items-center gap-1 rounded-md border px-1.5 text-[10.5px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                              isFullFrame
                                ? 'border-[#8C2D52] bg-[#8C2D52] text-white'
                                : 'border-[#E6D5C8] bg-white text-[#4A2535] hover:border-[#C48F36] hover:text-[#8C2D52]'
                            }`}
                          >
                            <Maximize2 className="h-3 w-3 shrink-0" />
                            <span>فول‌فریم</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openSinglePreview(slide.num)}
                            aria-label={`پیش‌نمایش اسلاید ${toPersianDigits(slide.num)}`}
                            title="پیش‌نمایش بزرگ"
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#E6D5C8] bg-white text-[#8C2D52] transition-colors hover:border-[#C48F36] hover:bg-[#F6E2EA]/50 shrink-0"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div
                        onClick={() => navigateToTab(slide.tab)}
                        className={`group w-full cursor-pointer overflow-hidden rounded-[20px] shadow-sm ring-1 transition-all duration-150 ${
                          activeTab === slide.tab
                            ? 'ring-2 ring-[#8C2D52] ring-offset-2 ring-offset-[#FAF4EC]'
                            : 'ring-[#4A2535]/12 hover:ring-[#C48F36]'
                        }`}
                      >
                        <ResponsiveSlideFrame
                          slideNumber={slide.num}
                          product={product}
                          theme={getSlideTheme(storyPalette, slide.num)}
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDownloadSingle(slide.num)}
                        disabled={downloadingTarget !== null}
                        className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-[#E6D5C8] bg-white px-3 text-xs font-semibold text-[#4A2535] transition-colors hover:border-[#8C2D52] hover:bg-[#F6E2EA]/60 hover:text-[#8C2D52] disabled:opacity-50 whitespace-nowrap"
                      >
                        <Download className="h-3.5 w-3.5 text-[#8C2D52]" />
                        {downloadingTarget === slide.num
                          ? 'در حال ذخیره...'
                          : `دانلود اسلاید ${toPersianDigits(slide.num)} (PNG)`}
                      </button>
                    </div>
                  </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-3 flex shrink-0 items-center gap-2 border-t border-[#EADCD1] pt-3 text-xs text-[#856371]">
              <span
                className="inline-block h-3.5 w-3.5 rounded-sm border border-black/15"
                style={{ backgroundColor: storyPalette.slide1.bgStart }}
                aria-hidden="true"
              />
              <span
                className="inline-block h-3.5 w-3.5 rounded-sm border border-black/15"
                style={{ backgroundColor: storyPalette.slide2.bgStart }}
                aria-hidden="true"
              />
              <span
                className="inline-block h-3.5 w-3.5 rounded-sm border border-black/15"
                style={{ backgroundColor: storyPalette.slide3.bgStart }}
                aria-hidden="true"
              />
              <span>پالت سه‌رنگه هماهنگ با محصول</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-fa">خروجی ۱۰۸۰ × ۱۹۲۰ پیکسل</span>
            </div>
          </section>
        </main>
      )}

      {feedbackMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-5 z-50 rounded-lg bg-[#8C2D52] px-4 py-2.5 text-xs font-semibold text-white shadow-lg"
        >
          {feedbackMessage}
        </div>
      )}

      <SingleSlidePreviewModal
        slideNumber={singlePreviewSlide}
        product={product}
        palette={storyPalette}
        onClose={handleGoBackStep}
        onDownloadSlide={handleDownloadSingle}
        isDownloading={downloadingTarget !== null}
      />

      <StoryPlayerModal
        open={playerState.open}
        initialSlide={playerState.initialSlide}
        product={product}
        palette={storyPalette}
        onClose={handleGoBackStep}
        onDownloadSlide={handleDownloadSingle}
      />

      <SuggestionsDrawer
        open={suggestionsOpen}
        onClose={handleGoBackStep}
        categories={categories}
        suggestions={suggestions}
        currentProduct={product}
        onAddCategory={handleAddCategory}
        onAddSuggestion={handleAddSuggestion}
        onDeleteSuggestion={handleDeleteSuggestion}
        onApplySuggestion={handleApplySuggestion}
        onOpenLayersEditor={openLayersFromSuggestions}
      />

      <EditableLayersDrawer
        open={layersOpen}
        onClose={handleGoBackStep}
        product={product}
        onChange={setProduct}
        onImageFileSelected={(file) => handleImageFileSelected(file, 'all')}
        palette={storyPalette}
      />

      <OfflineIndicator />
    </div>
  );
}
