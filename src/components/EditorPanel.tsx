import React, { useRef, useState } from 'react';
import {
  ImagePlus,
  Link2,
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
} from '../data/presets';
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
    <div className="flex h-full flex-col border-l border-[#E2DCD3] bg-[#EDE7DF]">
      {/* First-Slot Refresh / New Slide Button + 3-Step Tab Navigation */}
      <div className="border-b border-[#E2DCD3] px-3 pt-4 pb-3">
        <div className="grid grid-cols-4 gap-1 rounded-lg bg-[#E1DAD0] p-1">
          <button
            type="button"
            onClick={onNewStory}
            title="به‌روزرسانی و صفر کردن نرم‌افزار برای ساخت اسلاید جدید"
            className="flex h-9 items-center justify-center gap-1 rounded-md bg-[#B8794B] px-1.5 text-[11px] font-bold text-white shadow-xs transition-colors hover:bg-[#9F6439] whitespace-nowrap shrink-0"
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
                    ? 'bg-white text-[#174C3C] shadow-xs'
                    : 'text-[#73685E] hover:text-[#49382F]'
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
                <label className="text-xs font-bold text-[#49382F]">
                  دسته‌بندی محصول
                </label>
                <button
                  type="button"
                  onClick={() => setAddingCategory((v) => !v)}
                  className="flex items-center gap-1 text-[11px] font-semibold text-[#174C3C] transition-colors hover:text-[#113B2E] whitespace-nowrap"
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
                    className="h-9 flex-1 rounded-lg border border-[#DDD4C8] bg-white px-2.5 text-xs text-[#49382F] outline-none focus:border-[#174C3C]"
                  />
                  <button
                    type="button"
                    onClick={handleConfirmNewCategory}
                    className="h-9 rounded-lg bg-[#174C3C] px-3 text-xs font-semibold text-white hover:bg-[#113B2E] whitespace-nowrap"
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
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DDD4C8] bg-white text-[#73685E] hover:bg-[#F7F4EF]"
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
                            ? 'border-[#174C3C] bg-[#DCE8DF] text-[#174C3C]'
                            : 'border-[#DDD4C8] bg-white text-[#49382F] hover:border-[#B8794B] hover:bg-[#FAF7F2]'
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
                              ? 'text-[#174C3C]/75 hover:bg-[#174C3C]/10 hover:text-[#174C3C]'
                              : 'text-[#73685E] hover:bg-[#EDE7DF] hover:text-red-700'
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
            <div className="border-t border-[#E2DCD3] pt-5">
              <label
                htmlFor="product-name"
                className="mb-1.5 block text-xs font-bold text-[#49382F]"
              >
                نام محصول (نمایش در اسلاید اول و دوم)
              </label>
              <input
                id="product-name"
                type="text"
                value={product.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder="مثلاً: شیرینی تر فرانسوی و نان کروسان کره"
                className="h-10 w-full rounded-lg border border-[#DDD4C8] bg-white px-3 text-sm font-medium text-[#49382F] outline-none transition-colors focus:border-[#174C3C]"
              />
            </div>

            {/* 3-Photo Independent Upload Slots + Shortcut to Full Image Studio */}
            <div className="border-t border-[#E2DCD3] pt-5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold text-[#49382F]">
                  تصاویر اسلایدها (تا ۳ عکس مجزا)
                </span>
                <button
                  type="button"
                  onClick={() => triggerUploadFor('all')}
                  className="text-[11px] font-semibold text-[#174C3C] transition-colors hover:text-[#113B2E] whitespace-nowrap"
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

              <div className="space-y-2.5 rounded-xl border border-[#DDD4C8] bg-white p-3 shadow-2xs">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-[10.5px] leading-relaxed text-[#73685E]">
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
                            ? 'border-[#174C3C] bg-[#F3F8F5]'
                            : 'border-[#DDD4C8] bg-[#FAF8F5] hover:border-[#B8794B]'
                        }`}
                      >
                        <div className="relative aspect-square w-full overflow-hidden bg-[#E3DDD4]">
                          {imgSrc ? (
                            <img
                              src={imgSrc}
                              alt={`عکس اسلاید ${toPersianDigits(sNum)}`}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover transition-transform duration-150 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-[#73685E]">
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
                        <span className="truncate px-1 py-1 text-[10.5px] font-bold text-[#49382F]">
                          اسلاید {toPersianDigits(sNum)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={onOpenImageSettings}
                  className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-[#174C3C] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#113B2E] whitespace-nowrap"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">نورپردازی، سایه، برند و رنگ‌بندی</span>
                </button>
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
                    className="mb-1.5 block text-xs font-bold text-[#49382F]"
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
                    className="tabular-fa h-10 w-full rounded-lg border border-[#DDD4C8] bg-white px-3 text-left text-sm font-bold text-[#49382F] outline-none transition-colors focus:border-[#174C3C]"
                  />
                  <p className="tabular-fa mt-1 text-[11px] text-[#73685E]">
                    {formatToman(product.price)} تومان
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="product-original-price"
                    className="mb-1.5 block text-xs font-bold text-[#49382F]"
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
                    className="tabular-fa h-10 w-full rounded-lg border border-[#DDD4C8] bg-white px-3 text-left text-sm font-medium text-[#49382F] outline-none transition-colors focus:border-[#174C3C]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="product-unit"
                  className="mb-1.5 block text-xs font-bold text-[#49382F]"
                >
                  وزن یا اندازه سرو (زیر نام محصول)
                </label>
                <input
                  id="product-unit"
                  type="text"
                  value={product.unitLabel}
                  onChange={(e) => updateField('unitLabel', e.target.value)}
                  placeholder="مثلاً: هر قرص ۵۰۰ گرمی / هر اسلایس ۱۸۰ گرمی"
                  className="h-10 w-full rounded-lg border border-[#DDD4C8] bg-white px-3 text-xs text-[#49382F] outline-none transition-colors focus:border-[#174C3C]"
                />
              </div>

              <div>
                <label
                  htmlFor="product-price-note"
                  className="mb-1.5 block text-xs font-bold text-[#49382F]"
                >
                  توضیح اختیاری زیر قیمت (خالی = خلوت)
                </label>
                <input
                  id="product-price-note"
                  type="text"
                  value={product.priceNote}
                  onChange={(e) => updateField('priceNote', e.target.value)}
                  placeholder="در صورت نیاز یادداشت کوتاه بنویسید..."
                  className="h-10 w-full rounded-lg border border-[#DDD4C8] bg-white px-3 text-xs text-[#49382F] outline-none transition-colors focus:border-[#174C3C]"
                />
              </div>
            </div>

            {/* Optional Technical Specs Toggle */}
            <div className="border-t border-[#E2DCD3] pt-5">
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#DDD4C8] bg-white px-3.5 py-2.5">
                <span className="text-xs font-semibold text-[#49382F]">
                  نمایش مشخصات فنی در اسلاید دوم (اختیاری)
                </span>
                <input
                  type="checkbox"
                  checked={product.showSpecs}
                  onChange={(e) => updateField('showSpecs', e.target.checked)}
                  className="h-4 w-4 cursor-pointer accent-[#174C3C]"
                />
              </label>

              {product.showSpecs && (
                <div className="mt-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#49382F]">
                      ردیف‌های مشخصات (حداکثر ۴ مورد)
                    </span>
                    <button
                      type="button"
                      onClick={() => handleAddSpec()}
                      disabled={product.specs.length >= 4}
                      className="flex h-8 items-center gap-1 rounded-md bg-[#DCE8DF] px-2.5 text-[11px] font-semibold text-[#174C3C] transition-colors hover:bg-[#CCE0D1] disabled:opacity-40 whitespace-nowrap"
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
                          className="h-9 w-[40%] rounded-lg border border-[#DDD4C8] bg-white px-2.5 text-xs text-[#49382F] outline-none focus:border-[#174C3C]"
                        />
                        <input
                          type="text"
                          value={spec.value}
                          onChange={(e) =>
                            handleSpecChange(spec.id, 'value', e.target.value)
                          }
                          placeholder="مقدار"
                          className="h-9 flex-1 rounded-lg border border-[#DDD4C8] bg-white px-2.5 text-xs font-medium text-[#49382F] outline-none focus:border-[#174C3C]"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveSpec(spec.id)}
                          aria-label="حذف مشخصه"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#73685E] transition-colors hover:bg-white hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div>
                    <p className="mb-2 text-[11px] font-medium text-[#73685E]">
                      پیشنهاد سریع برای «{getCategoryLabel(product.category, categories)}»:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {quickSpecs.map((qs) => (
                        <button
                          key={qs.label}
                          type="button"
                          onClick={() => handleAddSpec(qs.label, qs.value)}
                          disabled={product.specs.length >= 4}
                          className="h-8 rounded-md border border-[#DDD4C8] bg-white px-2.5 text-[11px] font-medium text-[#49382F] transition-colors hover:border-[#174C3C] hover:text-[#174C3C] disabled:opacity-40 whitespace-nowrap"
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
                  className="mb-1.5 block text-xs font-bold text-[#49382F]"
                >
                  لینک صفحه سفارش (با کلیک روی دکمه باز می‌شود)
                </label>
                <input
                  id="buy-url"
                  type="url"
                  dir="ltr"
                  value={product.buyUrl}
                  onChange={(e) => updateField('buyUrl', e.target.value)}
                  placeholder="https://yourbakery.ir/order"
                  className="h-10 w-full rounded-lg border border-[#DDD4C8] bg-white px-3 text-left text-xs text-[#49382F] outline-none transition-colors focus:border-[#174C3C]"
                />
              </div>

              <div>
                <label
                  htmlFor="link-sticker-label"
                  className="mb-1.5 block text-xs font-bold text-[#49382F]"
                >
                  متن دکمه سفارش
                </label>
                <input
                  id="link-sticker-label"
                  type="text"
                  value={product.linkStickerLabel}
                  onChange={(e) => updateField('linkStickerLabel', e.target.value)}
                  placeholder="سفارش آنلاین"
                  className="h-10 w-full rounded-lg border border-[#DDD4C8] bg-white px-3 text-xs text-[#49382F] outline-none transition-colors focus:border-[#174C3C]"
                />
              </div>

              <div>
                <label
                  htmlFor="cta-headline"
                  className="mb-1.5 block text-xs font-bold text-[#49382F]"
                >
                  تیتر دعوت به خرید (اسلاید ۳)
                </label>
                <input
                  id="cta-headline"
                  type="text"
                  value={product.ctaHeadline}
                  onChange={(e) => updateField('ctaHeadline', e.target.value)}
                  placeholder="همین حالا گرم و تازه سفارش دهید"
                  className="h-10 w-full rounded-lg border border-[#DDD4C8] bg-white px-3 text-xs text-[#49382F] outline-none transition-colors focus:border-[#174C3C]"
                />
              </div>

              <div>
                <label
                  htmlFor="cta-subtext"
                  className="mb-1.5 block text-xs font-bold text-[#49382F]"
                >
                  توضیح ارسال یا خرید (اختیاری)
                </label>
                <input
                  id="cta-subtext"
                  type="text"
                  value={product.ctaSubtext}
                  onChange={(e) => updateField('ctaSubtext', e.target.value)}
                  placeholder="ارسال سریع و تازه تا درب منزل"
                  className="h-10 w-full rounded-lg border border-[#DDD4C8] bg-white px-3 text-xs text-[#49382F] outline-none transition-colors focus:border-[#174C3C]"
                />
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#DDD4C8] bg-white px-3.5 py-2.5">
                <span className="text-xs font-semibold text-[#49382F]">
                  نمایش کد QR قابل اسکن در اسلاید سوم (اختیاری)
                </span>
                <input
                  type="checkbox"
                  checked={product.showQrCode}
                  onChange={(e) => updateField('showQrCode', e.target.checked)}
                  className="h-4 w-4 cursor-pointer accent-[#174C3C]"
                />
              </label>

              {product.showQrCode && (
                <div>
                  <label
                    htmlFor="delivery-note"
                    className="mb-1.5 block text-xs font-bold text-[#49382F]"
                  >
                    توضیح کنار کد QR
                  </label>
                  <input
                    id="delivery-note"
                    type="text"
                    value={product.deliveryNote}
                    onChange={(e) => updateField('deliveryNote', e.target.value)}
                    placeholder="دوربین گوشی را بگیرید یا روی دکمه بالا بزنید"
                    className="h-10 w-full rounded-lg border border-[#DDD4C8] bg-white px-3 text-xs text-[#49382F] outline-none focus:border-[#174C3C]"
                  />
                </div>
              )}
            </div>

            <div className="border-t border-[#E2DCD3] pt-5">
              <label className="mb-2 block text-xs font-bold text-[#49382F]">
                سبک فونت و قاب
              </label>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#E1DAD0] p-1">
                {styles.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => updateField('visualStyle', st.id)}
                    className={`h-9 rounded-md px-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      product.visualStyle === st.id
                        ? 'bg-white text-[#174C3C] shadow-xs'
                        : 'text-[#73685E] hover:text-[#49382F]'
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
      <div className="flex items-center justify-between border-t border-[#E8DED2] bg-[#EDE2D2] px-5 py-3">
        <span className="tabular-fa text-[11px] font-semibold text-[#897B6D]">
          مرحله {activeTab === 'intro' ? '۱' : activeTab === 'price' ? '۲' : '۳'} از ۳
        </span>

        {activeTab === 'link' ? (
          <button
            type="button"
            onClick={onOpenImageSettings}
            className="flex h-9 items-center gap-1.5 rounded-lg bg-[#174C3C] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#113B2E] whitespace-nowrap"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            تنظیمات تصویر و قاب
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onTabChange(activeTab === 'intro' ? 'price' : 'link')}
            className="h-9 rounded-lg bg-[#174C3C] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#113B2E] whitespace-nowrap"
          >
            مرحله بعد
          </button>
        )}
      </div>
    </div>
  );
};
