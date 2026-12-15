import React, { useEffect } from 'react';
import { Download, X } from 'lucide-react';
import { ComputedStoryPalette, StoryProduct } from '../types/story';
import { getSlideTheme } from '../utils/colorExtractor';
import { ResponsiveSlideFrame } from './ResponsiveSlideFrame';
import { toPersianDigits } from '../utils/persian';

interface SingleSlidePreviewModalProps {
  slideNumber: 1 | 2 | 3 | null;
  product: StoryProduct;
  palette: ComputedStoryPalette;
  onClose: () => void;
  onDownloadSlide: (slide: 1 | 2 | 3) => void;
  isDownloading: boolean;
}

const SLIDE_TITLES: Record<1 | 2 | 3, string> = {
  1: 'اسلاید ۱ · عکس و نام محصول',
  2: 'اسلاید ۲ · قیمت محصول',
  3: 'اسلاید ۳ · لینک سفارش',
};

export const SingleSlidePreviewModal: React.FC<SingleSlidePreviewModalProps> = ({
  slideNumber,
  product,
  palette,
  onClose,
  onDownloadSlide,
  isDownloading,
}) => {
  useEffect(() => {
    if (!slideNumber) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [slideNumber, onClose]);

  if (!slideNumber) return null;

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={SLIDE_TITLES[slideNumber]}
      onClick={onClose}
    >
      <div
        className="flex w-full max-w-[min(390px,calc((100dvh-7.5rem)*9/16))] min-w-[230px] flex-col items-center gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex w-full items-center justify-between gap-2 text-white">
          <span className="truncate text-xs font-semibold text-white/90">
            {SLIDE_TITLES[slideNumber]}
          </span>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => onDownloadSlide(slideNumber)}
              disabled={isDownloading}
              className="flex h-9 items-center gap-1.5 rounded-lg bg-white px-3 text-xs font-bold text-[#8C2D52] transition-colors hover:bg-[#F6E2EA] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              دانلود اسلاید {toPersianDigits(slideNumber)}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20 shrink-0"
              aria-label="بستن پیش‌نمایش"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="w-full overflow-hidden rounded-[22px] bg-black shadow-2xl ring-1 ring-white/15">
          <ResponsiveSlideFrame
            slideNumber={slideNumber}
            product={product}
            theme={getSlideTheme(palette, slideNumber)}
          />
        </div>
      </div>
    </div>
  );
};
