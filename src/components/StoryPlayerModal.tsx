import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Pause, Play, X } from 'lucide-react';
import { ComputedStoryPalette, StoryProduct } from '../types/story';
import { getSlideTheme } from '../utils/colorExtractor';
import { ResponsiveSlideFrame } from './ResponsiveSlideFrame';
import { toPersianDigits } from '../utils/persian';

interface StoryPlayerModalProps {
  open: boolean;
  initialSlide?: 1 | 2 | 3;
  product: StoryProduct;
  palette: ComputedStoryPalette;
  onClose: () => void;
  onDownloadSlide: (slide: 1 | 2 | 3) => void;
}

const SLIDE_DURATION_MS = 4500;

export const StoryPlayerModal: React.FC<StoryPlayerModalProps> = ({
  open,
  initialSlide = 1,
  product,
  palette,
  onClose,
  onDownloadSlide,
}) => {
  const [activeSlide, setActiveSlide] = useState<1 | 2 | 3>(initialSlide);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (open) {
      setActiveSlide(initialSlide);
      setIsPlaying(true);
      setProgress(0);
    }
  }, [open, initialSlide]);

  useEffect(() => {
    if (!open || !isPlaying) return;
    const stepMs = 50;
    const increment = (stepMs / SLIDE_DURATION_MS) * 100;

    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev + increment >= 100) {
          setActiveSlide((cur) => (cur === 3 ? 1 : ((cur + 1) as 1 | 2 | 3)));
          return 0;
        }
        return prev + increment;
      });
    }, stepMs);

    return () => window.clearInterval(timer);
  }, [open, isPlaying]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') {
        setActiveSlide((cur) => (cur === 3 ? 1 : ((cur + 1) as 1 | 2 | 3)));
        setProgress(0);
      }
      if (e.key === 'ArrowRight') {
        setActiveSlide((cur) => (cur === 1 ? 3 : ((cur - 1) as 1 | 2 | 3)));
        setProgress(0);
      }
      if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const goNext = () => {
    setActiveSlide((cur) => (cur === 3 ? 1 : ((cur + 1) as 1 | 2 | 3)));
    setProgress(0);
  };

  const goPrev = () => {
    setActiveSlide((cur) => (cur === 1 ? 3 : ((cur - 1) as 1 | 2 | 3)));
    setProgress(0);
  };

  const slideLabels: Record<1 | 2 | 3, string> = {
    1: 'اسلاید ۱ · تصویر و نام محصول',
    2: 'اسلاید ۲ · قیمت محصول',
    3: 'اسلاید ۳ · لینک سفارش',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="پیش‌نمایش استوری سه‌اسلایده"
      onClick={onClose}
    >
      <div
        className="relative flex w-full max-w-[min(365px,calc((100dvh-11rem)*9/16))] min-w-[230px] flex-col items-center gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar above phone preview */}
        <div className="flex w-full items-center justify-between text-white">
          <span className="text-xs font-medium text-white/85">
            {slideLabels[activeSlide]}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20"
              aria-label={isPlaying ? 'توقف پخش' : 'ادامه پخش'}
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => onDownloadSlide(activeSlide)}
              className="flex h-9 items-center gap-1.5 rounded-lg bg-white px-3 text-xs font-bold text-[#8C2D52] transition-colors hover:bg-[#F6E2EA] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              دانلود اسلاید {toPersianDigits(activeSlide)}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20"
              aria-label="بستن پیش‌نمایش"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Phone-framed Story Preview */}
        <div className="relative w-full overflow-hidden rounded-[22px] bg-black shadow-2xl ring-1 ring-white/15">
          <div
            dir="ltr"
            className="pointer-events-none absolute inset-x-3 top-2.5 z-20 flex gap-1.5"
          >
            {([1, 2, 3] as const).map((idx) => {
              const widthPercent =
                idx < activeSlide ? 100 : idx === activeSlide ? progress : 0;
              return (
                <div
                  key={idx}
                  className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30"
                >
                  <div
                    className="h-full bg-white transition-[width] duration-75"
                    style={{ width: `${widthPercent}%` }}
                  />
                </div>
              );
            })}
          </div>

          <ResponsiveSlideFrame
            slideNumber={activeSlide}
            product={product}
            theme={getSlideTheme(palette, activeSlide)}
          />

          {/* Tap zones (leave bottom center clear on slide 3 so order button remains clickable) */}
          <button
            type="button"
            onClick={goPrev}
            aria-label="اسلاید قبلی"
            className="absolute inset-y-16 right-0 z-10 w-1/4 cursor-pointer bg-transparent"
          />
          <button
            type="button"
            onClick={goNext}
            aria-label="اسلاید بعدی"
            className="absolute inset-y-16 left-0 z-10 w-1/4 cursor-pointer bg-transparent"
          />
        </div>

        {/* Bottom quick slide switcher */}
        <div className="flex w-full items-center justify-between">
          <button
            type="button"
            onClick={goPrev}
            className="flex h-10 items-center gap-1 rounded-lg bg-white/10 px-3 text-xs font-medium text-white transition-colors hover:bg-white/20 whitespace-nowrap shrink-0"
          >
            <ChevronRight className="h-4 w-4" />
            قبلی
          </button>

          <div className="flex items-center gap-1.5">
            {([1, 2, 3] as const).map((idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setActiveSlide(idx);
                  setProgress(0);
                }}
                className={`h-8 rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeSlide === idx
                    ? 'bg-[#F6E2EA] text-[#8C2D52]'
                    : 'bg-white/10 text-white/80 hover:bg-white/20'
                }`}
              >
                اسلاید {toPersianDigits(idx)}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={goNext}
            className="flex h-10 items-center gap-1 rounded-lg bg-white/10 px-3 text-xs font-medium text-white transition-colors hover:bg-white/20 whitespace-nowrap shrink-0"
          >
            بعدی
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
