import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'toolbar' | 'mobile';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
}) => {
  const { isInstallable, isInstalled, isIOS, iosBrowser, isInIframe, install } =
    usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome === 'unavailable') {
        setGuideOpen(true);
      }
      return;
    }
    setGuideOpen(true);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const buttonClass =
    variant === 'header'
      ? 'flex h-8 sm:h-9 items-center gap-1 rounded-lg bg-[#C48F36] px-2 text-[11px] font-bold text-white shadow-xs transition-colors hover:bg-[#A87624] whitespace-nowrap shrink-0 sm:gap-1.5 sm:px-3 sm:text-xs'
      : variant === 'mobile'
      ? 'flex h-8 items-center gap-1.5 rounded-md bg-[#C48F36] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#A87624] whitespace-nowrap shrink-0'
      : 'flex h-8 items-center gap-1.5 rounded-lg bg-[#C48F36] px-3 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#A87624] whitespace-nowrap shrink-0';

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className={buttonClass}
        title="نصب اپلیکیشن شیرینی یاس"
      >
        <Smartphone className="h-3.5 w-3.5 shrink-0" />
        <span className="sm:hidden">نصب</span>
        <span className="hidden sm:inline">نصب اپ</span>
      </button>

      {guideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="راهنمای نصب اپلیکیشن شیرینی یاس"
          onClick={() => setGuideOpen(false)}
        >
          <div
            dir="rtl"
            className="w-full max-w-[440px] overflow-hidden rounded-2xl border border-[#E6D5C8] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-[#8C2D52] px-5 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <Smartphone className="h-5 w-5 text-[#F6E2EA]" />
                <div>
                  <h2 className="text-sm font-extrabold">
                    نصب اپلیکیشن شیرینی یاس
                  </h2>
                  <p className="text-[11px] text-white/80">
                    اجرای تمام‌صفحه روی موبایل و سیستم (کامپیوتر، آیفون و اندروید)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label="بستن"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5 text-xs leading-relaxed text-[#4A2535]">
              {isIOS ? (
                <>
                  {(iosBrowser === 'in-app' || isInIframe) && (
                    <div className="space-y-2.5 rounded-xl border border-[#C48F36]/45 bg-[#FCF6EC] p-3.5">
                      <p className="font-bold text-[#8A5A1A]">
                        مهم برای آیفون و آیپد:
                      </p>
                      <p className="text-[11.5px] leading-6 text-[#4A2535]">
                        در مرورگرهای داخلی (تلگرام، واتساپ، اینستاگرام) یا قاب پیش‌نمایش، سیستم اپل گزینه نصب اپلیکیشن را نشان نمی‌دهد. ابتدا صفحه را مستقیماً در مرورگر{' '}
                        <strong>Safari</strong> باز کنید:
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        {currentUrl && (
                          <a
                            href={currentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex h-9 items-center gap-1.5 rounded-lg bg-[#8C2D52] px-3 text-[11px] font-bold text-white transition-colors hover:bg-[#702040] whitespace-nowrap"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            باز کردن صفحه مستقل
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleCopyUrl()}
                          className="flex h-9 items-center gap-1.5 rounded-lg border border-[#E6D5C8] bg-white px-3 text-[11px] font-semibold text-[#4A2535] transition-colors hover:border-[#8C2D52] whitespace-nowrap"
                        >
                          {copiedLink ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#8C2D52]" />
                              لینک کپی شد
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5 text-[#8C2D52]" />
                              کپی لینک برای Safari
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {iosBrowser === 'chrome' && !isInIframe && (
                    <div className="space-y-2.5 rounded-xl border border-[#E6D5C8] bg-[#FAF4EC]/75 p-3.5">
                      <p className="font-bold text-[#8C2D52]">
                        نصب در کروم آیفون (Chrome iOS):
                      </p>
                      <ol className="list-decimal space-y-1.5 pr-4 text-[#4A2535]">
                        <li>
                          در نوار آدرس بالای کروم روی آیکون{' '}
                          <span className="inline-flex items-center gap-0.5 font-bold text-[#8C2D52]">
                            <Share className="inline h-3.5 w-3.5" /> Share
                          </span>{' '}
                          بزنید.
                        </li>
                        <li>
                          گزینه{' '}
                          <strong className="text-[#8C2D52]">
                            Add to Home Screen
                          </strong>{' '}
                          را انتخاب کنید و روی <strong>Add</strong> بزنید.
                        </li>
                      </ol>
                      <div className="flex items-center justify-between gap-2 border-t border-[#EADCD1] pt-2">
                        <span className="text-[11px] text-[#856371]">
                          اگر گزینه نصب را ندیدید، لینک را در Safari باز کنید:
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleCopyUrl()}
                          className="flex h-8 shrink-0 items-center gap-1 rounded-md border border-[#E6D5C8] bg-white px-2.5 text-[11px] font-semibold text-[#4A2535]"
                        >
                          {copiedLink ? (
                            <>
                              <Check className="h-3 w-3 text-[#8C2D52]" />
                              کپی شد
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3 text-[#8C2D52]" />
                              کپی لینک
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2.5 rounded-xl border border-[#E6D5C8] bg-[#FAF6F1] p-3.5">
                    <p className="font-bold text-[#8C2D52]">
                      مراحل نصب در مرورگر Safari آیفون و آیپد:
                    </p>
                    <ol className="list-decimal space-y-2 pr-4 text-[#4A2535]">
                      <li>
                        در نوار پایین (یا بالای آیپد) روی دکمه{' '}
                        <span className="inline-flex items-center gap-1 rounded bg-[#F6E2EA] px-1.5 py-0.5 font-bold text-[#8C2D52]">
                          <Share className="inline h-3.5 w-3.5" /> Share
                        </span>{' '}
                        بزنید.
                      </li>
                      <li>
                        منو را به بالا بکشید و{' '}
                        <span className="inline-flex items-center gap-1 rounded bg-[#F6E2EA] px-1.5 py-0.5 font-bold text-[#8C2D52]">
                          <PlusSquare className="inline h-3.5 w-3.5" /> Add to Home Screen
                        </span>{' '}
                        را انتخاب کنید.
                      </li>
                      <li>
                        مطمئن شوید کلید{' '}
                        <strong className="text-[#8C2D52]">
                          Open as Web App
                        </strong>{' '}
                        روشن است و در بالا روی <strong>Add</strong> بزنید.
                      </li>
                    </ol>
                  </div>
                </>
              ) : (
                <div className="space-y-2.5 rounded-xl border border-[#E6D5C8] bg-[#FAF6F1] p-3.5">
                  <p className="font-bold text-[#8C2D52]">
                    نصب روی سیستم (ویندوز و مک) و گوشی اندروید:
                  </p>
                  <ol className="list-decimal space-y-1.5 pr-4 text-[#4A2535]">
                    <li>
                      برنامه را در مرورگر <strong>Google Chrome</strong> یا <strong>Microsoft Edge</strong> باز کنید.
                    </li>
                    <li>
                      در کامپیوتر، روی آیکون{' '}
                      <span className="inline-flex items-center gap-0.5 font-bold text-[#8C2D52]">
                        <Download className="inline h-3.5 w-3.5" /> نصب
                      </span>{' '}
                      در سمت راست نوار آدرس (یا منوی مرورگر ← <strong>Install app</strong>) کلیک کنید تا نرم‌افزار روی سیستم نصب شود.
                    </li>
                    <li>
                      در گوشی اندروید، روی منوی سه‌نقطه (⋮) بالا بزنید و گزینه{' '}
                      <strong className="text-[#8C2D52]">
                        Install app / Add to Home screen
                      </strong>{' '}
                      را انتخاب کنید.
                    </li>
                  </ol>
                </div>
              )}

              <p className="text-[11px] text-[#856371]">
                پس از نصب، آیکون «شیرینی یاس» روی صفحه اصلی گوشی یا دسکتاپ سیستم اضافه می‌شود و برنامه به‌صورت مستقل و تمام‌صفحه (با اینترنت و حتی در حالت آفلاین) اجرا می‌گردد.
              </p>

              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="h-9 w-full rounded-lg bg-[#8C2D52] text-xs font-bold text-white transition-colors hover:bg-[#702040]"
              >
                متوجه شدم
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
