import React, { useRef, useState } from 'react';
import {
  ArrowUpLeft,
  BookmarkPlus,
  Layers,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  BakerySuggestion,
  CustomCategory,
  ProductCategory,
  StoryProduct,
} from '../types/story';
import { getCategoryLabel } from '../data/presets';
import {
  cleanNumericInput,
  formatPersianNumberInput,
  formatToman,
  toPersianDigits,
} from '../utils/persian';

interface SuggestionsDrawerProps {
  open: boolean;
  onClose: () => void;
  categories: CustomCategory[];
  suggestions: BakerySuggestion[];
  currentProduct: StoryProduct;
  onAddCategory: (label: string) => void;
  onAddSuggestion: (item: BakerySuggestion) => void;
  onDeleteSuggestion: (id: string) => void;
  onApplySuggestion: (item: BakerySuggestion) => void;
  onOpenLayersEditor: () => void;
}

export const SuggestionsDrawer: React.FC<SuggestionsDrawerProps> = ({
  open,
  onClose,
  categories,
  suggestions,
  currentProduct,
  onAddCategory,
  onAddSuggestion,
  onDeleteSuggestion,
  onApplySuggestion,
  onOpenLayersEditor,
}) => {
  const [filterCat, setFilterCat] = useState<'all' | ProductCategory>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [addingCatInline, setAddingCatInline] = useState(false);
  const [newCatName, setNewCatName] = useState('');

  // New custom content item state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ProductCategory>(
    categories[0]?.id || 'cake'
  );
  const [price, setPrice] = useState('');
  const [unitLabel, setUnitLabel] = useState('');
  const [bestTime, setBestTime] = useState('');
  const [ctaHeadline, setCtaHeadline] = useState('همین حالا گرم و تازه سفارش دهید');
  const [note, setNote] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const filtered =
    filterCat === 'all'
      ? suggestions
      : suggestions.filter((s) => s.category === filterCat);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleCreateCustomItem = () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) return;

    const newItem: BakerySuggestion = {
      id: `custom-${Date.now()}`,
      category,
      title: cleanTitle,
      bestTime: bestTime.trim() || 'محصول اختصاصی فروشگاه شما',
      slide1Tip: note.trim() || `نمایش عکس و نام «${cleanTitle}» روی زمینه همرنگ محصول`,
      slide2Tip: price
        ? `قیمت ثبت‌شده: ${formatToman(price)} تومان${unitLabel ? ` (${unitLabel})` : ''}`
        : 'نمایش قیمت شفاف روی زمینه سفید و متضاد',
      slide3Tip: ctaHeadline.trim() || 'دکمه مستقیم سفارش آنلاین',
      isCustom: true,
      customProduct: {
        name: cleanTitle,
        price: cleanNumericInput(price) || '150000',
        unitLabel: unitLabel.trim(),
        ctaHeadline: ctaHeadline.trim() || 'همین حالا گرم و تازه سفارش دهید',
        ctaSubtext: 'ارسال سریع و تازه تا درب منزل',
        imageUrl: photoDataUrl || undefined,
      },
    };

    onAddSuggestion(newItem);
    setTitle('');
    setPrice('');
    setUnitLabel('');
    setBestTime('');
    setNote('');
    setPhotoDataUrl('');
    setShowAddForm(false);
  };

  const handleSaveCurrentProduct = () => {
    const cleanTitle = currentProduct.name.trim() || 'محصول جدید';
    const item: BakerySuggestion = {
      id: `saved-${Date.now()}`,
      category: currentProduct.category,
      title: cleanTitle,
      bestTime: 'ذخیره‌شده از استوری‌ساز فعلی',
      slide1Tip: `نمایش عکس و نام «${cleanTitle}»`,
      slide2Tip: `قیمت: ${formatToman(currentProduct.price)} تومان${
        currentProduct.unitLabel ? ` · ${currentProduct.unitLabel}` : ''
      }`,
      slide3Tip: currentProduct.ctaHeadline || 'سفارش آنلاین',
      isCustom: true,
      customProduct: {
        name: cleanTitle,
        price: currentProduct.price,
        originalPrice: currentProduct.originalPrice,
        unitLabel: currentProduct.unitLabel,
        ctaHeadline: currentProduct.ctaHeadline,
        ctaSubtext: currentProduct.ctaSubtext,
        imageUrl:
          currentProduct.imageUrl.length < 500_000
            ? currentProduct.imageUrl
            : undefined,
      },
    };
    onAddSuggestion(item);
  };

  const handleInlineAddCategory = () => {
    const trimmed = newCatName.trim();
    if (!trimmed) return;
    onAddCategory(trimmed);
    setNewCatName('');
    setAddingCatInline(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="پیشنهاد محتوا و بانک محصولات"
      onClick={onClose}
    >
      <aside
        dir="rtl"
        className="flex h-full w-full max-w-[620px] flex-col bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#E2DCD3] bg-[#174C3C] px-6 py-4 text-white">
          <div className="min-w-0">
            <h2 className="text-base font-extrabold text-white">
              پیشنهاد محتوا و بانک محصولات شما
            </h2>
            <p className="mt-0.5 text-xs text-white/80">
              انواع شیرینی، کیک و نان‌های دلخواه خود را اضافه کنید و هر زمان با یک کلیک اجرا کنید
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/15 hover:text-white"
            aria-label="بستن"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Action Bar + Category Filter */}
        <div className="space-y-3 border-b border-[#E2DCD3] bg-[#EDE7DF] px-6 py-4">
          {/* Layer Editor Entry inside Content Hub */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#DDD4C8] bg-white px-3.5 py-2.5">
            <div className="min-w-0">
              <span className="block text-xs font-bold text-[#49382F]">
                ویرایشگر لایه‌ها و تصویر
              </span>
              <span className="text-[11px] text-[#73685E]">
                مدیریت لایه‌های متن، قاب، عناصر بصری شیرینی و نان و خروجی لایه‌باز
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLayersEditor();
              }}
              className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#174C3C] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#113B2E] whitespace-nowrap"
            >
              <Layers className="h-3.5 w-3.5" />
              باز کردن ویرایشگر لایه‌ها
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="flex h-9 items-center gap-1.5 rounded-lg bg-[#174C3C] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#113B2E] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              {showAddForm ? 'بستن فرم افزودن' : 'افزودن محصول / محتوای جدید'}
            </button>

            <button
              type="button"
              onClick={handleSaveCurrentProduct}
              className="flex h-9 items-center gap-1.5 rounded-lg border border-[#B8794B] bg-[#FAF6F0] px-3 text-xs font-semibold text-[#7E4D29] transition-colors hover:bg-[#B8794B] hover:text-white whitespace-nowrap"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              ذخیره محصول فعلی در لیست
            </button>

            <button
              type="button"
              onClick={() => setAddingCatInline((v) => !v)}
              className="flex h-9 items-center gap-1 rounded-lg border border-[#DDD4C8] bg-white px-3 text-xs font-semibold text-[#49382F] transition-colors hover:border-[#174C3C] hover:text-[#174C3C] whitespace-nowrap"
            >
              + دسته جدید
            </button>
          </div>

          {addingCatInline && (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleInlineAddCategory();
                }}
                placeholder="نام دسته‌بندی جدید (مثلاً: نان رژیمی، دسر، کیک تولد...)"
                className="h-9 flex-1 rounded-lg border border-[#DDD4C8] bg-white px-3 text-xs text-[#49382F] outline-none focus:border-[#174C3C]"
              />
              <button
                type="button"
                onClick={handleInlineAddCategory}
                className="h-9 rounded-lg bg-[#174C3C] px-3.5 text-xs font-semibold text-white hover:bg-[#113B2E] whitespace-nowrap"
              >
                ثبت دسته
              </button>
            </div>
          )}

          {/* Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilterCat('all')}
              className={`h-8 rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                filterCat === 'all'
                  ? 'bg-[#DCE8DF] text-[#174C3C] ring-1 ring-[#174C3C]/35'
                  : 'bg-white text-[#73685E] ring-1 ring-[#DDD4C8] hover:text-[#49382F]'
              }`}
            >
              همه ({toPersianDigits(suggestions.length)})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFilterCat(cat.id)}
                className={`h-8 rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                  filterCat === cat.id
                    ? 'bg-[#DCE8DF] text-[#174C3C] ring-1 ring-[#174C3C]/35'
                    : 'bg-white text-[#73685E] ring-1 ring-[#DDD4C8] hover:text-[#49382F]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto bg-white px-6 py-5">
          {/* Add New Product / Content Form */}
          {showAddForm && (
            <div className="mb-6 rounded-xl border border-[#DDD4C8] bg-[#F2EFEA] p-4">
              <h3 className="mb-3 text-xs font-extrabold text-[#49382F]">
                ثبت محصول یا ایده استوری جدید
              </h3>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#49382F]">
                    نام محصول *
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="مثلاً: نان فوکاچیا رزماری / چیزکیک سن‌سباستین"
                    className="h-9 w-full rounded-lg border border-[#DDD4C8] bg-white px-3 text-xs text-[#49382F] outline-none focus:border-[#174C3C]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#49382F]">
                    دسته‌بندی
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="h-9 w-full rounded-lg border border-[#DDD4C8] bg-white px-2.5 text-xs text-[#49382F] outline-none focus:border-[#174C3C]"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#49382F]">
                    قیمت (تومان)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    value={formatPersianNumberInput(price)}
                    onChange={(e) => setPrice(cleanNumericInput(e.target.value))}
                    placeholder="۱۸۵,۰۰۰"
                    className="tabular-fa h-9 w-full rounded-lg border border-[#DDD4C8] bg-white px-3 text-left text-xs font-bold text-[#49382F] outline-none focus:border-[#174C3C]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#49382F]">
                    وزن یا واحد (اختیاری)
                  </label>
                  <input
                    type="text"
                    value={unitLabel}
                    onChange={(e) => setUnitLabel(e.target.value)}
                    placeholder="مثلاً: هر جعبه ۵۰۰ گرمی / هر عدد / یک اسلایس"
                    className="h-9 w-full rounded-lg border border-[#DDD4C8] bg-white px-3 text-xs text-[#49382F] outline-none focus:border-[#174C3C]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#49382F]">
                    تیتر اسلاید سفارش (اختیاری)
                  </label>
                  <input
                    type="text"
                    value={ctaHeadline}
                    onChange={(e) => setCtaHeadline(e.target.value)}
                    className="h-9 w-full rounded-lg border border-[#DDD4C8] bg-white px-3 text-xs text-[#49382F] outline-none focus:border-[#174C3C]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#49382F]">
                    ساعت پیشنهادی انتشار (اختیاری)
                  </label>
                  <input
                    type="text"
                    value={bestTime}
                    onChange={(e) => setBestTime(e.target.value)}
                    placeholder="مثلاً: ۸ صبح یا ۵ عصر"
                    className="h-9 w-full rounded-lg border border-[#DDD4C8] bg-white px-3 text-xs text-[#49382F] outline-none focus:border-[#174C3C]"
                  />
                </div>
              </div>

              <div className="mt-3">
                <label className="mb-1 block text-[11px] font-semibold text-[#49382F]">
                  یادداشت یا ایده کوتاه (اختیاری)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="نکته برای عکاسی یا معرفی این محصول..."
                  className="h-9 w-full rounded-lg border border-[#DDD4C8] bg-white px-3 text-xs text-[#49382F] outline-none focus:border-[#174C3C]"
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="flex h-9 items-center gap-1.5 rounded-lg border border-[#DDD4C8] bg-white px-3 text-xs font-semibold text-[#49382F] hover:border-[#B8794B] whitespace-nowrap"
                  >
                    <Upload className="h-3.5 w-3.5 text-[#174C3C]" />
                    {photoDataUrl ? 'عکس انتخاب شد (تغییر)' : 'انتخاب عکس محصول (اختیاری)'}
                  </button>
                  {photoDataUrl && (
                    <img
                      src={photoDataUrl}
                      alt="پیش‌نمایش"
                      className="h-9 w-9 rounded-md object-cover ring-1 ring-[#DDD4C8]"
                    />
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleCreateCustomItem}
                  disabled={!title.trim()}
                  className="h-9 rounded-lg bg-[#174C3C] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#113B2E] disabled:opacity-40 whitespace-nowrap"
                >
                  ذخیره در لیست
                </button>
              </div>
            </div>
          )}

          {/* Suggestions & Saved Products List */}
          <div className="divide-y divide-[#E2DCD3]">
            {filtered.map((item, idx) => (
              <div key={item.id} className="py-5 first:pt-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    {item.customProduct?.imageUrl && (
                      <img
                        src={item.customProduct.imageUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="h-12 w-12 shrink-0 rounded-lg object-cover ring-1 ring-[#DDD4C8]"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#73685E]">
                        {toPersianDigits(idx + 1)}. {getCategoryLabel(item.category, categories)} · {item.bestTime}
                      </p>
                      <h4 className="mt-1 text-sm font-bold text-[#49382F]">
                        {item.title}
                      </h4>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onApplySuggestion(item)}
                      className="flex h-9 items-center gap-1 rounded-lg bg-[#174C3C] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#113B2E] whitespace-nowrap"
                    >
                      اجرا در استوری
                      <ArrowUpLeft className="h-3.5 w-3.5" />
                    </button>
                    {item.isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteSuggestion(item.id)}
                        aria-label="حذف مورد"
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DDD4C8] text-[#73685E] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                <dl className="mt-3 space-y-1.5 text-xs leading-6 text-[#73685E]">
                  <div>
                    <dt className="inline font-semibold text-[#49382F]">اسلاید ۱: </dt>
                    <dd className="inline">{item.slide1Tip}</dd>
                  </div>
                  <div>
                    <dt className="inline font-semibold text-[#49382F]">اسلاید ۲: </dt>
                    <dd className="inline">{item.slide2Tip}</dd>
                  </div>
                  <div>
                    <dt className="inline font-semibold text-[#49382F]">اسلاید ۳: </dt>
                    <dd className="inline">{item.slide3Tip}</dd>
                  </div>
                </dl>
              </div>
            ))}

            {filtered.length === 0 && (
              <div className="py-12 text-center">
                <p className="text-xs text-[#73685E]">
                  هنوز محصولی در این دسته‌بندی ثبت نشده است.
                </p>
                <button
                  type="button"
                  onClick={() => setShowAddForm(true)}
                  className="mt-3 h-9 rounded-lg bg-[#174C3C] px-4 text-xs font-semibold text-white hover:bg-[#113B2E]"
                >
                  + افزودن اولین محصول
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Footer Summary */}
        <div className="flex items-center justify-end border-t border-[#E8DED2] bg-[#EDE2D2] px-6 py-3">
          <span className="tabular-fa text-[11px] font-medium text-[#897B6D]">
            {toPersianDigits(filtered.length)} محصول نمایش داده شده
          </span>
        </div>
      </aside>
    </div>
  );
};
