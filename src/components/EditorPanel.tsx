import React, { useRef, useState } from 'react';
import {
  ImagePlus,
  Link2,
  Maximize2,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CustomCategory, StoryProduct, VisualStyle } from '../types/story';
import {
  createEmptySpec,
  getCategoryLabel,
  getQuickSpecsForCategory,
  getSlideImageUrl,
  resolveSlideTransform,
} from '../data/presets';
import { EmeraldGem } from './EmeraldGem';
import {
  cleanNumericInput,
  formatPersianNumberInput,
  formatToman,
  toPersianDigits,
} from '../utils/persian';

export type EditorTab = 'intro' | 'price' | 'link';

interface EditorPanelProps {
  activeTab: EditorTab;
  onTabChange: (tab: EditorTab) => void;
  product: StoryProduct;
  onChange: (updater: (prev: StoryProduct) => StoryProduct) => void;
  categories: CustomCategory[];
  onAddCategory: (label: string) => void;
  onDeleteCategory: (id: string) => void;
  onImageFileSelected: (file: File, targetSlide?: 'all' | 1 | 2 | 3) => void;
  onOpenImageSettings: () => void;
  onNewStory: () => void;
}

export const EditorPanel: React.FC<EditorPanelProps> = ({
  activeTab,
  onTabChange,
  product,
  onChange,
  categories,
  onAddCategory,
  onDeleteCategory,
  onImageFileSelected,
  onOpenImageSettings,
  onNewStory,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadTargetRef = useRef<'all' | 1 | 2 | 3>('all');
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryLabel, setNewCategoryLabel] = useState('');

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

  const updateField = <K extends keyof StoryProduct>(
    field: K,
    value: StoryProduct[K]
  ) => {
    onChange((prev) => ({ ...prev, [field]: value }));
  };

  const handleConfirmNewCategory = () => {
    const trimmed = newCategoryLabel.trim();
    if (!trimmed) return;
    onAddCategory(trimmed);
    setNewCategoryLabel('');
    setAddingCategory(false);
  };

  const handleSpecChange = (id: string, key: 'label' | 'value', val: string) => {
    onChange((prev) => ({
      ...prev,
      specs: prev.specs.map((spec) =>
        spec.id === id ? { ...spec, [key]: val } : spec
      ),
    }));
  };

  const handleAddSpec = (label = '', value = '') => {
    onChange((prev) => {
      if (prev.specs.length >= 4) return prev;
      return {
        ...prev,
        showSpecs: true,
        specs: [...prev.specs, { ...createEmptySpec(), label, value }],
      };
    });
  };

  const handleRemoveSpec = (id: string) => {
    onChange((prev) => ({
      ...prev,
      specs: prev.specs.filter((spec) => spec.id !== id),
    }));
  };

  const quickSpecs = getQuickSpecsForCategory(product.category);

  const tabs: Array<{ id: EditorTab; label: string; icon: React.ReactNode }> = [
    { id: 'intro', label: '۱. عکس و نام', icon: <ImagePlus className="h-3.5 w-3.5" /> },
    { id: 'price', label: '۲. قیمت', icon: <Tag className="h-3.5 w-3.5" /> },
    { id: 'link', label: '۳. لینک سفارش', icon: <Link2 className="h-3.5 w-3.5" /> },
  ];

  const styles: Array<{ id: VisualStyle; label: string }> = [
    { id: 'editorial', label: 'کلاسیک قنادی' },
    { id: 'bold', label: 'پوستر مدرن' },
    { id: 'minimal', label: 'مینیمال' },
  ];

  return (
    <div className="flex h-full flex-col border-l border-[#E6D5C8] bg-[#F3E9DF]">
      {/* First-Slot Refresh / New Slide Button + 3-Step Tab Navigation */}
      <div className="border-b border-[#E6D5C8] px-3 pt-4 pb-3">
        <div className="grid grid-cols-4 gap-1 rounded-lg bg-[#E8D8CC] p-1">
          <button
            type="button"
            onClick={onNewStory}
            title="به‌روزرسانی و صفر کردن نرم‌افزار برای ساخت اسلاید جدید"
            className="flex h-9 items-center justify-center gap-1 rounded-md bg-[#C48F36] px-1.5 text-[11px] font-bold text-white shadow-xs transition-colors hover:bg-[#A87624] whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">اسلاید جدید</span>
          </button>

          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`flex h-9 items-center justify-center gap-1 rounded-md px-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-[#8C2D52] shadow-xs'
                    : 'text-[#856371] hover:text-[#4A2535]'
                }`}
              >
                {tab.icon}
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Clean Editor Form */}
      <div className="flex-1 overflow-y-auto px-5 py-5">
        {/* ============================================================
            TAB 1: خلوت و سریع — دسته‌بندی، نام محصول و عکس
           ============================================================ */}
        {activeTab === 'intro' && (
          <div className="space-y-6">
            {/* Category Selector + Add Custom Category */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-xs font-bold text-[#4A2535]">
                  دسته‌بندی محصول
                </label>
                <button
                  type="button"
                  onClick={() => setAddingCategory((v) => !v)}
                  className="flex items-center gap-1 text-[11px] font-semibold text-[#8C2D52] transition-colors hover:text-[#702040] whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  افزودن دسته‌بندی
                </button>
              </div>

              {addingCategory && (
                <div className="mb-2.5 flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newCategoryLabel}
                    onChange={(e) => setNewCategoryLabel(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleConfirmNewCategory();
                    }}
                    placeholder="مثلاً: شیرینی خشک، صبحانه، دسر..."
                    className="h-9 flex-1 rounded-lg border border-[#E6D5C8] bg-white px-2.5 text-xs text-[#4A2535] outline-none focus:border-[#8C2D52]"
                  />
                  <button
                    type="button"
                    onClick={handleConfirmNewCategory}
                    className="h-9 rounded-lg bg-[#8C2D52] px-3 text-xs font-semibold text-white hover:bg-[#702040] whitespace-nowrap"
                  >
                    ثبت
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingCategory(false);
                      setNewCategoryLabel('');
                    }}
                    aria-label="لغو"
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E6D5C8] bg-white text-[#856371] hover:bg-[#FAF6F1]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 gap-1.5">
                {categories.map((cat) => {
                  const selected = product.category === cat.id;
                  return (
                    <div key={cat.id} className="group relative flex items-center">
                      <button
                        type="button"
                        onClick={() => updateField('category', cat.id)}
                        className={`h-10 w-full rounded-lg border px-3 text-xs font-semibold transition-colors truncate ${
                          selected
                            ? 'border-[#8C2D52] bg-[#F6E2EA] text-[#8C2D52]'
                            : 'border-[#E6D5C8] bg-white text-[#4A2535] hover:border-[#C48F36] hover:bg-[#FAF6F1]'
                        } ${cat.isCustom ? 'pl-8' : ''}`}
                      >
                        {cat.label}
                      </button>
                      {cat.isCustom && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteCategory(cat.id);
                          }}
                          aria-label={`حذف دسته ${cat.label}`}
                          className={`absolute left-1.5 flex h-6 w-6 items-center justify-center rounded-md transition-colors ${
                            selected
                              ? 'text-[#8C2D52]/75 hover:bg-[#8C2D52]/10 hover:text-[#8C2D52]'
                              : 'text-[#856371] hover:bg-[#F3E9DF] hover:text-red-700'
                          }`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Product Name */}
            <div className="border-t border-[#EADCD1] pt-5">
              <label
                htmlFor="product-name"
                className="mb-1.5 block text-xs font-bold text-[#4A2535]"
              >
                نام محصول (نمایش در اسلاید اول و دوم)
              </label>
              <input
                id="product-name"
                type="text"
                value={product.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder="مثلاً: شیرینی تر فرانسوی و نان کروسان کره"
                className="h-10 w-full rounded-lg border border-[#E6D5C8] bg-white px-3 text-sm font-medium text-[#4A2535] outline-none transition-colors focus:border-[#8C2D52]"
              />
            </div>

            {/* 3-Photo Independent Upload Slots + Shortcut to Full Image Studio */}
            <div className="border-t border-[#EADCD1] pt-5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold text-[#4A2535]">
                  تصاویر اسلایدها (تا ۳ عکس مجزا)
                </span>
                <button
                  type="button"
                  onClick={() => triggerUploadFor('all')}
                  className="text-[11px] font-semibold text-[#8C2D52] transition-colors hover:text-[#702040] whitespace-nowrap"
                >
                  یک عکس برای همه
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />

              <div className="space-y-2.5 rounded-xl border border-[#E6D5C8] bg-white p-3 shadow-2xs">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-[10.5px] leading-relaxed text-[#856371]">
                      اولین عکسی که بارگذاری کنید، رنگ پس‌زمینه اسلایدها را خودکار با خود همگام می‌کند.
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                  {([1, 2, 3] as const).map((sNum) => {
                    const imgSrc = getSlideImageUrl(product, sNum);
                    const hasCustom = Boolean(product.slideImages?.[sNum]);
                    return (
                      <button
                        key={sNum}
                        type="button"
                        onClick={() => triggerUploadFor(sNum)}
                        className={`group flex flex-col overflow-hidden rounded-lg border text-center transition-colors ${
                          hasCustom
                            ? 'border-[#8C2D52] bg-[#FDF6F9]'
                            : 'border-[#E6D5C8] bg-[#FAF6F1] hover:border-[#C48F36]'
                        }`}
                      >
                        <div className="relative aspect-square w-full overflow-hidden bg-[#E8D8CC]">
                          {imgSrc ? (
                            <img
                              src={imgSrc}
                              alt={`عکس اسلاید ${toPersianDigits(sNum)}`}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover transition-transform duration-150 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-[#856371]">
                              <Upload className="h-4 w-4" />
                              <span className="text-[9.5px] font-medium">افزودن</span>
                            </div>
                          )}
                          {imgSrc && (
                            <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-black/55 py-1 text-[10px] font-semibold text-white">
                              <Upload className="h-2.5 w-2.5" />
                              <span>تعویض</span>
                            </div>
                          )}
                        </div>
                        <span className="truncate px-1 py-1 text-[10.5px] font-bold text-[#4A2535]">
                          اسلاید {toPersianDigits(sNum)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={onOpenImageSettings}
                  className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-[#8C2D52] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#702040] whitespace-nowrap"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">لوگو، وکتور، نورپردازی و رنگ‌بندی</span>
                </button>
              </div>
            </div>

            {/* Full-Frame Photo Mode (Edge-to-Edge No Frame + Shadowed Bottom Name & Yas Logo) */}
            <div className="border-t border-[#EADCD1] pt-5">
              <div className="rounded-xl border border-[#E6D5C8] bg-white p-3.5 shadow-2xs space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Maximize2 className="h-4 w-4 shrink-0 text-[#8C2D52]" />
                    <div>
                      <span className="block text-xs font-bold text-[#4A2535]">
                        نمایش تمام‌صفحه عکس (فول‌فریم بدون قاب)
                      </span>
                      <span className="block text-[10.5px] leading-relaxed text-[#856371]">
                        عکس کل صفحه را می‌گیرد و نام شیرینی، لوگوی یاس و نام شیرینی‌پزی با سایه پایین تصویر قرار می‌گیرند
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {([1, 2, 3] as const).map((sNum) => {
                    const active = Boolean(product.slideTransforms?.[sNum]?.fullFrame);
                    return (
                      <button
                        key={sNum}
                        type="button"
                        onClick={() =>
                          onChange((prev) => {
                            const curT = resolveSlideTransform(
                              prev.slideTransforms?.[sNum]
                            );
                            return {
                              ...prev,
                              slideTransforms: {
                                ...prev.slideTransforms,
                                [sNum]: {
                                  ...curT,
                                  fullFrame: !curT.fullFrame,
                                },
                              },
                            };
                          })
                        }
                        className={`h-8 rounded-lg border text-[10.5px] font-semibold transition-colors whitespace-nowrap ${
                          active
                            ? 'border-[#8C2D52] bg-[#8C2D52] text-white'
                            : 'border-[#E6D5C8] bg-[#FAF6F1] text-[#4A2535] hover:border-[#C48F36]'
                        }`}
                      >
                        اسلاید {toPersianDigits(sNum)}
                      </button>
                    );
                  })}
                  {(() => {
                    const allFull = ([1, 2, 3] as const).every((n) =>
                      Boolean(product.slideTransforms?.[n]?.fullFrame)
                    );
                    return (
                      <button
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            slideTransforms: {
                              1: {
                                ...resolveSlideTransform(prev.slideTransforms?.[1]),
                                fullFrame: !allFull,
                              },
                              2: {
                                ...resolveSlideTransform(prev.slideTransforms?.[2]),
                                fullFrame: !allFull,
                              },
                              3: {
                                ...resolveSlideTransform(prev.slideTransforms?.[3]),
                                fullFrame: !allFull,
                              },
                            },
                          }))
                        }
                        className={`h-8 rounded-lg border text-[10.5px] font-semibold transition-colors whitespace-nowrap ${
                          allFull
                            ? 'border-[#C48F36] bg-[#C48F36] text-white'
                            : 'border-[#E6D5C8] bg-[#FAF6F1] text-[#8C2D52] hover:border-[#8C2D52]'
                        }`}
                      >
                        {allFull ? 'خروج همه' : 'همه'}
                      </button>
                    );
                  })()}
                </div>

                {/* Quick Brand Logo & Name Switches right on Main Screen */}
                <div className="grid grid-cols-2 gap-1.5 border-t border-[#EADCD1] pt-2.5">
                  <label className="flex cursor-pointer items-center justify-between gap-1.5 rounded-lg border border-[#E6D5C8] bg-[#FAF6F1] px-2.5 py-1.5">
                    <span className="flex items-center gap-1 text-[11px] font-semibold text-[#4A2535] truncate">
                      <EmeraldGem size={15} logoUrl={product.brandLogoUrl} />
                      لوگوی یاس
                    </span>
                    <input
                      type="checkbox"
                      checked={product.showEmeraldGem}
                      onChange={(e) =>
                        updateField('showEmeraldGem', e.target.checked)
                      }
                      className="h-3.5 w-3.5 shrink-0 cursor-pointer accent-[#8C2D52]"
                    />
                  </label>

                  <label className="flex cursor-pointer items-center justify-between gap-1.5 rounded-lg border border-[#E6D5C8] bg-[#FAF6F1] px-2.5 py-1.5">
                    <span className="text-[11px] font-semibold text-[#4A2535] truncate">
                      نام «شیرینی یاس»
                    </span>
                    <input
                      type="checkbox"
                      checked={product.showBrandSignature}
                      onChange={(e) =>
                        updateField('showBrandSignature', e.target.checked)
                      }
                      className="h-3.5 w-3.5 shrink-0 cursor-pointer accent-[#8C2D52]"
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
            TAB 2: قیمت با اعداد فارسی و جداکننده سه‌رقمی
           ============================================================ */}
        {activeTab === 'price' && (
          <div className="space-y-6">
            <div className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="product-price"
                    className="mb-1.5 block text-xs font-bold text-[#4A2535]"
                  >
                    قیمت فروش (تومان)
                  </label>
                  <input
                    id="product-price"
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    value={formatPersianNumberInput(product.price)}
                    onChange={(e) =>
                      updateField('price', cleanNumericInput(e.target.value))
                    }
                    placeholder="۱۶۵,۰۰۰"
                    className="tabular-fa h-10 w-full rounded-lg border border-[#E6D5C8] bg-white px-3 text-left text-sm font-bold text-[#4A2535] outline-none transition-colors focus:border-[#8C2D52]"
                  />
                  <p className="tabular-fa mt-1 text-[11px] text-[#856371]">
                    {formatToman(product.price)} تومان
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="product-original-price"
                    className="mb-1.5 block text-xs font-bold text-[#4A2535]"
                  >
                    قیمت قبل تخفیف (اختیاری)
                  </label>
                  <input
                    id="product-original-price"
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    value={formatPersianNumberInput(product.originalPrice)}
                    onChange={(e) =>
                      updateField(
                        'originalPrice',
                        cleanNumericInput(e.target.value)
                      )
                    }
                    placeholder="۱۹۰,۰۰۰"
                    className="tabular-fa h-10 w-full rounded-lg border border-[#E6D5C8] bg-white px-3 text-left text-sm font-medium text-[#4A2535] outline-none transition-colors focus:border-[#8C2D52]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="product-unit"
                  className="mb-1.5 block text-xs font-bold text-[#4A2535]"
                >
                  وزن یا اندازه سرو (زیر نام محصول)
                </label>
                <input
                  id="product-unit"
                  type="text"
                  value={product.unitLabel}
                  onChange={(e) => updateField('unitLabel', e.target.value)}
                  placeholder="مثلاً: هر قرص ۵۰۰ گرمی / هر اسلایس ۱۸۰ گرمی"
                  className="h-10 w-full rounded-lg border border-[#E6D5C8] bg-white px-3 text-xs text-[#4A2535] outline-none transition-colors focus:border-[#8C2D52]"
                />
              </div>

              <div>
                <label
                  htmlFor="product-price-note"
                  className="mb-1.5 block text-xs font-bold text-[#4A2535]"
                >
                  توضیح اختیاری زیر قیمت (خالی = خلوت)
                </label>
                <input
                  id="product-price-note"
                  type="text"
                  value={product.priceNote}
                  onChange={(e) => updateField('priceNote', e.target.value)}
                  placeholder="در صورت نیاز یادداشت کوتاه بنویسید..."
                  className="h-10 w-full rounded-lg border border-[#E6D5C8] bg-white px-3 text-xs text-[#4A2535] outline-none transition-colors focus:border-[#8C2D52]"
                />
              </div>
            </div>

            {/* Optional Technical Specs Toggle */}
            <div className="border-t border-[#EADCD1] pt-5">
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#E6D5C8] bg-white px-3.5 py-2.5">
                <span className="text-xs font-semibold text-[#4A2535]">
                  نمایش مشخصات فنی در اسلاید دوم (اختیاری)
                </span>
                <input
                  type="checkbox"
                  checked={product.showSpecs}
                  onChange={(e) => updateField('showSpecs', e.target.checked)}
                  className="h-4 w-4 cursor-pointer accent-[#8C2D52]"
                />
              </label>

              {product.showSpecs && (
                <div className="mt-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#4A2535]">
                      ردیف‌های مشخصات (حداکثر ۴ مورد)
                    </span>
                    <button
                      type="button"
                      onClick={() => handleAddSpec()}
                      disabled={product.specs.length >= 4}
                      className="flex h-8 items-center gap-1 rounded-md bg-[#F6E2EA] px-2.5 text-[11px] font-semibold text-[#8C2D52] transition-colors hover:bg-[#EDD0DC] disabled:opacity-40 whitespace-nowrap"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      افزودن ردیف
                    </button>
                  </div>

                  <div className="space-y-2">
                    {product.specs.map((spec) => (
                      <div key={spec.id} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={spec.label}
                          onChange={(e) =>
                            handleSpecChange(spec.id, 'label', e.target.value)
                          }
                          placeholder="عنوان"
                          className="h-9 w-[40%] rounded-lg border border-[#E6D5C8] bg-white px-2.5 text-xs text-[#4A2535] outline-none focus:border-[#8C2D52]"
                        />
                        <input
                          type="text"
                          value={spec.value}
                          onChange={(e) =>
                            handleSpecChange(spec.id, 'value', e.target.value)
                          }
                          placeholder="مقدار"
                          className="h-9 flex-1 rounded-lg border border-[#E6D5C8] bg-white px-2.5 text-xs font-medium text-[#4A2535] outline-none focus:border-[#8C2D52]"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveSpec(spec.id)}
                          aria-label="حذف مشخصه"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#856371] transition-colors hover:bg-white hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div>
                    <p className="mb-2 text-[11px] font-medium text-[#856371]">
                      پیشنهاد سریع برای «{getCategoryLabel(product.category, categories)}»:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {quickSpecs.map((qs) => (
                        <button
                          key={qs.label}
                          type="button"
                          onClick={() => handleAddSpec(qs.label, qs.value)}
                          disabled={product.specs.length >= 4}
                          className="h-8 rounded-md border border-[#E6D5C8] bg-white px-2.5 text-[11px] font-medium text-[#4A2535] transition-colors hover:border-[#8C2D52] hover:text-[#8C2D52] disabled:opacity-40 whitespace-nowrap"
                        >
                          + {qs.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ============================================================
            TAB 3: لینک خرید کلیک‌پذیر، QR اختیاری و استایل
           ============================================================ */}
        {activeTab === 'link' && (
          <div className="space-y-6">
            <div className="space-y-3.5">
              <div>
                <label
                  htmlFor="buy-url"
                  className="mb-1.5 block text-xs font-bold text-[#4A2535]"
                >
                  لینک صفحه سفارش (با کلیک روی دکمه باز می‌شود)
                </label>
                <input
                  id="buy-url"
                  type="url"
                  dir="ltr"
                  value={product.buyUrl}
                  onChange={(e) => updateField('buyUrl', e.target.value)}
                  placeholder="https://shiriniiyas.ir/order"
                  className="h-10 w-full rounded-lg border border-[#E6D5C8] bg-white px-3 text-left text-xs text-[#4A2535] outline-none transition-colors focus:border-[#8C2D52]"
                />
              </div>

              <div>
                <label
                  htmlFor="link-sticker-label"
                  className="mb-1.5 block text-xs font-bold text-[#4A2535]"
                >
                  متن دکمه سفارش
                </label>
                <input
                  id="link-sticker-label"
                  type="text"
                  value={product.linkStickerLabel}
                  onChange={(e) => updateField('linkStickerLabel', e.target.value)}
                  placeholder="سفارش آنلاین"
                  className="h-10 w-full rounded-lg border border-[#E6D5C8] bg-white px-3 text-xs text-[#4A2535] outline-none transition-colors focus:border-[#8C2D52]"
                />
              </div>

              <div>
                <label
                  htmlFor="cta-headline"
                  className="mb-1.5 block text-xs font-bold text-[#4A2535]"
                >
                  تیتر دعوت به خرید (اسلاید ۳)
                </label>
                <input
                  id="cta-headline"
                  type="text"
                  value={product.ctaHeadline}
                  onChange={(e) => updateField('ctaHeadline', e.target.value)}
                  placeholder="همین حالا گرم و تازه سفارش دهید"
                  className="h-10 w-full rounded-lg border border-[#E6D5C8] bg-white px-3 text-xs text-[#4A2535] outline-none transition-colors focus:border-[#8C2D52]"
                />
              </div>

              <div>
                <label
                  htmlFor="cta-subtext"
                  className="mb-1.5 block text-xs font-bold text-[#4A2535]"
                >
                  توضیح ارسال یا خرید (اختیاری)
                </label>
                <input
                  id="cta-subtext"
                  type="text"
                  value={product.ctaSubtext}
                  onChange={(e) => updateField('ctaSubtext', e.target.value)}
                  placeholder="ارسال سریع و تازه تا درب منزل"
                  className="h-10 w-full rounded-lg border border-[#E6D5C8] bg-white px-3 text-xs text-[#4A2535] outline-none transition-colors focus:border-[#8C2D52]"
                />
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#E6D5C8] bg-white px-3.5 py-2.5">
                <span className="text-xs font-semibold text-[#4A2535]">
                  نمایش کد QR قابل اسکن در اسلاید سوم (اختیاری)
                </span>
                <input
                  type="checkbox"
                  checked={product.showQrCode}
                  onChange={(e) => updateField('showQrCode', e.target.checked)}
                  className="h-4 w-4 cursor-pointer accent-[#8C2D52]"
                />
              </label>

              {product.showQrCode && (
                <div>
                  <label
                    htmlFor="delivery-note"
                    className="mb-1.5 block text-xs font-bold text-[#4A2535]"
                  >
                    توضیح کنار کد QR
                  </label>
                  <input
                    id="delivery-note"
                    type="text"
                    value={product.deliveryNote}
                    onChange={(e) => updateField('deliveryNote', e.target.value)}
                    placeholder="دوربین گوشی را بگیرید یا روی دکمه بالا بزنید"
                    className="h-10 w-full rounded-lg border border-[#E6D5C8] bg-white px-3 text-xs text-[#4A2535] outline-none focus:border-[#8C2D52]"
                  />
                </div>
              )}
            </div>

            <div className="border-t border-[#EADCD1] pt-5">
              <label className="mb-2 block text-xs font-bold text-[#4A2535]">
                سبک فونت و قاب
              </label>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#E8D8CC] p-1">
                {styles.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => updateField('visualStyle', st.id)}
                    className={`h-9 rounded-md px-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      product.visualStyle === st.id
                        ? 'bg-white text-[#8C2D52] shadow-xs'
                        : 'text-[#856371] hover:text-[#4A2535]'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Step Progress & Forward Action */}
      <div className="flex items-center justify-between border-t border-[#E6D5C8] bg-[#F3E9DF] px-5 py-3">
        <span className="tabular-fa text-[11px] font-semibold text-[#856371]">
          مرحله {activeTab === 'intro' ? '۱' : activeTab === 'price' ? '۲' : '۳'} از ۳
        </span>

        {activeTab === 'link' ? (
          <button
            type="button"
            onClick={onOpenImageSettings}
            className="flex h-9 items-center gap-1.5 rounded-lg bg-[#8C2D52] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#702040] whitespace-nowrap"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            تنظیمات تصویر و قاب
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onTabChange(activeTab === 'intro' ? 'price' : 'link')}
            className="h-9 rounded-lg bg-[#8C2D52] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#702040] whitespace-nowrap"
          >
            مرحله بعد
          </button>
        )}
      </div>
    </div>
  );
};
