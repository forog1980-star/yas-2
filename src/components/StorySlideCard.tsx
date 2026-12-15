import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { CakeSlice, ExternalLink, ImageOff } from 'lucide-react';
import {
  ComputedSlideTheme,
  GlowPosition,
  LayerVisibilityConfig,
  LightDirection,
  StoryProduct,
} from '../types/story';
import { getSlideImageUrl, resolveSlideTransform } from '../data/presets';
import {
  calculateDiscountPercent,
  formatToman,
  getSafeHttpUrl,
  toPersianDigits,
} from '../utils/persian';
import { EmeraldGem } from './EmeraldGem';
import { SlideStickersOverlay } from './DecorativeStickers';
import { buildCssGradient, hexToRgba } from '../utils/colorExtractor';

const LIGHT_POS_CSS: Record<LightDirection, string> = {
  'top-right': '82% 14%',
  'top-left': '18% 14%',
  'top-center': '50% 10%',
  center: '50% 48%',
  bottom: '50% 88%',
};

const GLOW_POS_CSS: Record<GlowPosition, string> = {
  'top-right': '84% 12%',
  'top-left': '16% 12%',
  center: '50% 44%',
  bottom: '50% 88%',
};

interface StorySlideCardProps {
  slideNumber: 1 | 2 | 3;
  product: StoryProduct;
  theme: ComputedSlideTheme;
  compact?: boolean;
  visibility?: LayerVisibilityConfig;
}

const DEFAULT_VISIBILITY: LayerVisibilityConfig = {
  background: true,
  frame: true,
  brand: true,
  photo: true,
  stickers: true,
  text: true,
  priceOrButton: true,
};

export const StorySlideCard: React.FC<StorySlideCardProps> = ({
  slideNumber,
  product,
  theme,
  compact = false,
  visibility = DEFAULT_VISIBILITY,
}) => {
  const [imgError, setImgError] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const slideImageUrl = getSlideImageUrl(product, slideNumber);

  useEffect(() => {
    setImgError(false);
  }, [slideImageUrl]);

  useEffect(() => {
    let active = true;
    if (slideNumber === 3 && product.showQrCode) {
      const target = getSafeHttpUrl(product.buyUrl) ?? 'https://shiriniiyas.ir';
      QRCode.toDataURL(target, {
        width: 180,
        margin: 1,
        color: {
          dark: '#171715',
          light: '#FFFFFF',
        },
      })
        .then((url) => {
          if (active) setQrDataUrl(url);
        })
        .catch(() => {
          if (active) setQrDataUrl('');
        });
    } else {
      setQrDataUrl('');
    }
    return () => {
      active = false;
    };
  }, [slideNumber, product.showQrCode, product.buyUrl]);

  const discountPct = calculateDiscountPercent(product.price, product.originalPrice);
  const validSpecs = product.showSpecs
    ? product.specs.filter((s) => s.label.trim() || s.value.trim()).slice(0, 4)
    : [];

  const safeBuyUrl = getSafeHttpUrl(product.buyUrl);
  const isBold = product.visualStyle === 'bold';
  const t = resolveSlideTransform(product.slideTransforms?.[slideNumber]);

  const filterParts = [
    `brightness(${t.brightness}%)`,
    `contrast(${t.contrast}%)`,
    `saturate(${t.saturation}%)`,
  ];
  if (t.warmth > 0) {
    filterParts.push(`sepia(${Math.round(t.warmth * 0.55)}%)`);
  } else if (t.warmth < 0) {
    filterParts.push(`hue-rotate(${Math.round(t.warmth * 0.4)}deg)`);
  }

  const imgStyle: React.CSSProperties = {
    transform: `translate(${t.offsetX * 0.45}%, ${t.offsetY * 0.45}%) scale(${t.zoom})`,
    filter: filterParts.join(' '),
  };

  const photoShape = t.photoShape ?? 'auto';
  const photoBorder = t.photoBorder ?? 'thin';
  const storyFrameStyle = product.storyFrameStyle ?? 'single';

  const photoRadiusPx = Math.max(0, Math.min(36, t.radius));
  const photoShadowCss =
    t.shadowBlur > 0 && t.shadowOpacity > 0
      ? `0 ${t.shadowOffsetY}px ${t.shadowBlur}px ${hexToRgba(
          t.shadowColor,
          t.shadowOpacity / 100
        )}`
      : undefined;

  const photoBorderCss =
    photoBorder === 'none'
      ? 'none'
      : photoBorder === 'thick'
      ? `3px solid ${theme.border}`
      : photoBorder === 'double'
      ? '3px solid rgba(255, 255, 255, 0.92)'
      : `1px solid ${theme.border}`;

  const getPhotoFrameBoxStyle = (slideNum: 1 | 2 | 3): React.CSSProperties => {
    const baseRadius =
      photoShape === 'circle'
        ? '9999px'
        : photoShape === 'arch'
        ? '999px 999px 14px 14px'
        : `${photoRadiusPx}px`;

    const base: React.CSSProperties = {
      borderRadius: baseRadius,
      border: photoBorderCss,
      boxShadow:
        photoBorder === 'double'
          ? `${photoShadowCss ? `${photoShadowCss}, ` : ''}0 0 0 1px ${theme.border}`
          : photoShadowCss,
    };

    if (photoShape === 'auto') {
      return { ...base, width: '100%', height: '100%' };
    }

    const ratioMap: Record<Exclude<typeof photoShape, 'auto'>, string> = {
      square: '1 / 1',
      rectangle: '4 / 3',
      portrait: '3 / 4',
      arch: slideNum === 1 ? '4 / 5' : '4 / 5',
      circle: '1 / 1',
    };

    if (slideNum === 1) {
      return {
        ...base,
        aspectRatio: ratioMap[photoShape],
        width: photoShape === 'portrait' || photoShape === 'circle' ? '92%' : '100%',
        maxWidth: '100%',
        maxHeight: '100%',
      };
    }

    return {
      ...base,
      aspectRatio: ratioMap[photoShape],
      height: '100%',
      maxHeight: '100%',
      maxWidth: '100%',
    };
  };

  const renderPhotoOverlays = () => (
    <>
      {t.warmth !== 0 && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundColor:
              t.warmth > 0
                ? `rgba(255, 190, 95, ${((t.warmth / 45) * 0.14).toFixed(3)})`
                : `rgba(155, 210, 255, ${((Math.abs(t.warmth) / 30) * 0.12).toFixed(3)})`,
            mixBlendMode: t.warmth > 0 ? 'soft-light' : 'color',
          }}
        />
      )}
      {t.lightIntensity > 0 && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(circle at ${LIGHT_POS_CSS[t.lightAngle]}, ${hexToRgba(
              t.lightColor,
              (t.lightIntensity / 100) * 0.72
            )} 0%, ${hexToRgba(
              t.lightColor,
              (t.lightIntensity / 100) * 0.22
            )} 42%, rgba(255,255,255,0) 78%)`,
            mixBlendMode: 'screen',
          }}
        />
      )}
      {t.vignette > 0 && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(circle at 50% 50%, rgba(12,8,5,0) 40%, rgba(12,8,5,${(
              (t.vignette / 100) *
              0.82
            ).toFixed(3)}) 100%)`,
          }}
        />
      )}
    </>
  );

  const showBrandBlock =
    visibility.brand && (product.showBrandSignature || product.showEmeraldGem);

  const hasActiveSlideStickers =
    visibility.stickers &&
    (product.stickers ?? []).some(
      (s) => s.enabled && (s.slides === 'all' || s.slides === slideNumber)
    );

  const onlyPhotoVisible =
    visibility.photo &&
    !visibility.background &&
    !visibility.frame &&
    !showBrandBlock &&
    !hasActiveSlideStickers &&
    !visibility.text &&
    !visibility.priceOrButton;

  const isFullFrame = Boolean(t.fullFrame) && !onlyPhotoVisible;

  const renderFullFrameBrandLockup = () => {
    if (!showBrandBlock) return null;
    return (
      <div className="mt-2.5 flex w-full items-center justify-center gap-2">
        <span
          className="h-[1px] flex-1"
          style={{
            background:
              'linear-gradient(to left, rgba(244, 212, 132, 0.72), transparent)',
          }}
        />
        <div className="flex shrink-0 items-center gap-1.5">
          {product.showEmeraldGem && (
            <EmeraldGem
              size={compact ? 20 : 24}
              logoUrl={product.brandLogoUrl}
              className="shrink-0 ring-1 ring-[#F4D484]/90 drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
            />
          )}
          {product.showBrandSignature && (
            <span
              className="text-[11px] font-extrabold tracking-tight text-white sm:text-[12px]"
              style={{ textShadow: '0 2px 8px rgba(0, 0, 0, 0.78)' }}
            >
              {product.shopName || 'شیرینی یاس'}
            </span>
          )}
        </div>
        <span
          className="h-[1px] flex-1"
          style={{
            background:
              'linear-gradient(to right, rgba(244, 212, 132, 0.72), transparent)',
          }}
        />
      </div>
    );
  };

  const renderBrandSignature = () => {
    if (!showBrandBlock) return null;
    const hairlineColor = theme.isDark
      ? 'rgba(255, 255, 255, 0.34)'
      : theme.border;

    return (
      <div
        className={`flex w-full items-center justify-center gap-2.5 ${
          product.brandPosition === 'top' ? 'pb-[3.2%]' : 'pt-[3.5%]'
        }`}
      >
        <span
          className="h-[1px] flex-1"
          style={{
            background: `linear-gradient(to left, ${hairlineColor}, transparent)`,
          }}
        />
        <div className="flex shrink-0 items-center gap-1.5">
          {product.showEmeraldGem && (
            <EmeraldGem
              size={compact ? 17 : 20}
              logoUrl={product.brandLogoUrl}
              className="shrink-0 ring-1 ring-[#C9963B]/60 drop-shadow-[0_1px_2px_rgba(0,0,0,0.22)]"
            />
          )}
          {product.showBrandSignature && (
            <span
              className="text-[10.5px] font-extrabold tracking-tight sm:text-[11.5px]"
              style={{ color: theme.textPrimary }}
            >
              {product.shopName || 'شیرینی یاس'}
            </span>
          )}
        </div>
        <span
          className="h-[1px] flex-1"
          style={{
            background: `linear-gradient(to right, ${hairlineColor}, transparent)`,
          }}
        />
      </div>
    );
  };

  const renderFallbackArt = () => (
    <div
      className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center"
      style={{ backgroundColor: theme.surface, color: theme.textSecondary }}
    >
      {slideImageUrl ? (
        <ImageOff className="h-7 w-7 opacity-60" />
      ) : (
        <CakeSlice className="h-7 w-7 opacity-60" />
      )}
      <span className="text-[11px] font-medium">
        {slideImageUrl ? 'تصویر بارگذاری نشد' : 'عکس محصول را بارگذاری کنید'}
      </span>
    </div>
  );

  const glowAlpha = (theme.glowIntensity / 100) * (theme.isDark ? 0.48 : 0.72);

  return (
    <div
      dir="rtl"
      className="relative aspect-[9/16] w-full overflow-hidden select-none transition-colors duration-200"
      style={{
        background: visibility.background ? buildCssGradient(theme) : '#FFFFFF',
        color: theme.textPrimary,
      }}
    >
      {/* Customizable Ambient Studio Glow */}
      {visibility.background && theme.softGlow && theme.glowIntensity > 0 && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(circle at ${GLOW_POS_CSS[theme.glowPosition]}, ${hexToRgba(
              theme.glowColor,
              glowAlpha
            )} 0%, ${hexToRgba(theme.glowColor, glowAlpha * 0.28)} 34%, rgba(255,255,255,0) 70%)`,
          }}
        />
      )}

      {/* Customizable Background Depth Vignette */}
      {visibility.background && theme.bgVignette > 0 && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(circle at 50% 48%, rgba(12,8,5,0) 42%, rgba(12,8,5,${(
              (theme.bgVignette / 100) *
              0.72
            ).toFixed(3)}) 100%)`,
          }}
        />
      )}

      {/* Configurable Outer Story Frame (hidden in Full-Frame mode) */}
      {!isFullFrame && visibility.frame && storyFrameStyle !== 'none' && (
        <>
          <div
            className="pointer-events-none absolute inset-[4%] rounded-[14px]"
            style={{
              border:
                storyFrameStyle === 'bold'
                  ? `3px solid ${theme.frameBorder}`
                  : storyFrameStyle === 'dashed'
                  ? `1.5px dashed ${theme.frameBorder}`
                  : `1.5px solid ${theme.frameBorder}`,
            }}
          />
          {storyFrameStyle === 'double' && (
            <div
              className="pointer-events-none absolute inset-[5.4%] rounded-[10px]"
              style={{
                border: `1px solid ${theme.frameBorder}`,
                opacity: 0.65,
              }}
            />
          )}
        </>
      )}

      {onlyPhotoVisible ? (
        <div className="relative h-full w-full overflow-hidden">
          {slideImageUrl && !imgError ? (
            <>
              <img
                src={slideImageUrl}
                alt={product.name || 'تصویر محصول'}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="h-full w-full object-cover transition-transform duration-150"
                style={imgStyle}
              />
              {renderPhotoOverlays()}
            </>
          ) : (
            renderFallbackArt()
          )}
        </div>
      ) : isFullFrame ? (
        <div className="relative h-full w-full overflow-hidden">
          {/* Edge-to-Edge Full-Bleed Product Photo */}
          {visibility.photo && (
            <div className="absolute inset-0">
              {slideImageUrl && !imgError ? (
                <>
                  <img
                    src={slideImageUrl}
                    alt={product.name || 'تصویر محصول'}
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="h-full w-full object-cover transition-transform duration-150"
                    style={imgStyle}
                  />
                  {renderPhotoOverlays()}
                </>
              ) : (
                renderFallbackArt()
              )}
            </div>
          )}

          {/* Smooth Dark Bottom Gradient Shadow for Crisp Legibility */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%]"
            style={{
              background:
                'linear-gradient(to top, rgba(16, 7, 11, 0.90) 0%, rgba(16, 7, 11, 0.66) 36%, rgba(16, 7, 11, 0.24) 68%, rgba(16, 7, 11, 0) 100%)',
            }}
          />

          {/* Bottom Overlaid Content over Shadow */}
          <div
            className={`relative z-10 flex h-full w-full flex-col justify-end text-center text-white ${
              compact ? 'px-[7.5%] pb-[7.5%] pt-[12%]' : 'px-[8%] pb-[8%] pt-[12%]'
            }`}
          >
            {/* FULL-FRAME SLIDE 1 */}
            {slideNumber === 1 && (
              <div className="flex w-full flex-col items-center">
                {visibility.text && (
                  <h3
                    className={`leading-[1.28] text-balance text-white ${
                      isBold
                        ? 'font-display-fa text-[24px] sm:text-[28px]'
                        : 'text-[19px] font-extrabold sm:text-[22px]'
                    } ${product.name.trim() ? '' : 'opacity-65'}`}
                    style={{
                      textShadow:
                        '0 3px 16px rgba(0, 0, 0, 0.82), 0 1px 4px rgba(0, 0, 0, 0.65)',
                    }}
                  >
                    {product.name.trim() || 'نام شیرینی یا محصول'}
                  </h3>
                )}
                {renderFullFrameBrandLockup()}
              </div>
            )}

            {/* FULL-FRAME SLIDE 2 */}
            {slideNumber === 2 && (
              <div className="flex w-full flex-col items-center gap-2">
                {visibility.text && (
                  <div className="w-full text-center">
                    <h3
                      className={`line-clamp-2 text-[15px] font-extrabold leading-snug text-white text-balance sm:text-[17px] ${
                        product.name.trim() ? '' : 'opacity-65'
                      }`}
                      style={{ textShadow: '0 2px 12px rgba(0, 0, 0, 0.8)' }}
                    >
                      {product.name.trim() || 'نام شیرینی یا محصول'}
                    </h3>
                    {product.unitLabel && (
                      <p
                        className="mt-0.5 text-[10px] font-semibold text-white/85 sm:text-[10.5px]"
                        style={{ textShadow: '0 1px 6px rgba(0, 0, 0, 0.75)' }}
                      >
                        {product.unitLabel}
                      </p>
                    )}
                  </div>
                )}

                {visibility.priceOrButton && (
                  <div
                    className="flex w-full flex-col items-center justify-center rounded-[14px] px-3.5 py-2.5 text-center backdrop-blur-[4px]"
                    style={{
                      backgroundColor: 'rgba(18, 7, 12, 0.58)',
                      border: '1px solid rgba(244, 212, 132, 0.48)',
                    }}
                  >
                    {discountPct && (
                      <span className="text-[10px] font-bold text-[#F4D484]">
                        قیمت با {toPersianDigits(discountPct)}٪ تخفیف
                      </span>
                    )}
                    {discountPct && product.originalPrice && (
                      <span className="tabular-fa text-[10.5px] font-medium text-white/70 line-through">
                        {formatToman(product.originalPrice)} تومان
                      </span>
                    )}
                    <div
                      className={`tabular-fa leading-none tracking-tight text-white ${
                        isBold
                          ? 'font-display-fa text-[32px] sm:text-[36px]'
                          : 'text-[26px] font-black sm:text-[31px]'
                      } ${product.price.trim() ? '' : 'opacity-50'}`}
                      style={{ textShadow: '0 2px 10px rgba(0,0,0,0.65)' }}
                    >
                      {product.price.trim() ? formatToman(product.price) : '—'}
                    </div>
                    <span className="mt-0.5 text-[10.5px] font-bold text-[#F4D484]">
                      تومان
                    </span>
                    {product.priceNote.trim() && (
                      <p className="mt-1 line-clamp-1 text-[9px] text-white/80">
                        {product.priceNote}
                      </p>
                    )}
                  </div>
                )}

                {visibility.priceOrButton && validSpecs.length > 0 && (
                  <div className="w-full rounded-[10px] bg-black/40 px-2.5 py-1 backdrop-blur-[2px]">
                    {validSpecs.map((spec) => (
                      <div
                        key={spec.id}
                        className="flex items-center justify-between gap-2 border-t border-white/15 py-0.5 text-[9px] first:border-t-0"
                      >
                        <span className="shrink-0 font-medium text-white/75">
                          {spec.label || 'ویژگی'}
                        </span>
                        <span className="tabular-fa truncate text-left font-bold text-white">
                          {spec.value || '—'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {renderFullFrameBrandLockup()}
              </div>
            )}

            {/* FULL-FRAME SLIDE 3 */}
            {slideNumber === 3 && (
              <div className="flex w-full flex-col items-center gap-2.5">
                {visibility.text && (
                  <div className="w-full px-1 text-center">
                    <h3
                      className={`leading-[1.3] text-balance text-white ${
                        isBold
                          ? 'font-display-fa text-[21px] sm:text-[24px]'
                          : 'text-[16.5px] font-extrabold sm:text-[18.5px]'
                      } ${product.ctaHeadline.trim() ? '' : 'opacity-65'}`}
                      style={{ textShadow: '0 2px 14px rgba(0, 0, 0, 0.8)' }}
                    >
                      {product.ctaHeadline.trim() || 'تیتر دعوت به سفارش'}
                    </h3>
                    {product.ctaSubtext.trim() && (
                      <p
                        className="mt-1 line-clamp-2 text-[9.5px] leading-relaxed text-white/85 sm:text-[10.5px]"
                        style={{ textShadow: '0 1px 6px rgba(0, 0, 0, 0.75)' }}
                      >
                        {product.ctaSubtext}
                      </p>
                    )}
                  </div>
                )}

                {visibility.priceOrButton && (
                  <div className="w-full">
                    {safeBuyUrl ? (
                      <a
                        href={safeBuyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="flex w-full items-center justify-center gap-2 rounded-[12px] px-4 py-2.5 text-center shadow-lg transition-opacity hover:opacity-90"
                        style={{
                          backgroundColor: theme.accent,
                          color: theme.accentText,
                        }}
                      >
                        <ExternalLink className="h-4 w-4 shrink-0" />
                        <span className="truncate text-[12.5px] font-extrabold sm:text-[13.5px]">
                          {product.linkStickerLabel || 'سفارش آنلاین'}
                        </span>
                      </a>
                    ) : (
                      <div
                        className="flex w-full items-center justify-center gap-2 rounded-[12px] px-4 py-2.5 text-center shadow-lg"
                        style={{
                          backgroundColor: theme.accent,
                          color: theme.accentText,
                        }}
                      >
                        <ExternalLink className="h-4 w-4 shrink-0" />
                        <span className="truncate text-[12.5px] font-extrabold sm:text-[13.5px]">
                          {product.linkStickerLabel || 'سفارش آنلاین'}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {visibility.priceOrButton && product.showQrCode && (
                  <div className="flex w-full items-center justify-between gap-2.5 rounded-[12px] border border-white/25 bg-black/55 p-2 backdrop-blur-[4px]">
                    <div className="min-w-0 flex-1 text-right">
                      <p className="text-[9.5px] font-bold text-white sm:text-[10px]">
                        اسکن سریع برای سفارش
                      </p>
                      {product.deliveryNote.trim() && (
                        <p className="mt-0.5 line-clamp-2 text-[8.5px] leading-relaxed text-white/80">
                          {product.deliveryNote}
                        </p>
                      )}
                    </div>
                    <div className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-[8px] bg-white p-1">
                      {qrDataUrl ? (
                        <img
                          src={qrDataUrl}
                          alt="کد QR لینک خرید"
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <div className="h-full w-full rounded bg-stone-200" />
                      )}
                    </div>
                  </div>
                )}

                {renderFullFrameBrandLockup()}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div
          className={`relative flex h-full flex-col ${
            compact ? 'px-[8.5%] py-[8%]' : 'px-[9%] py-[8.5%]'
          }`}
        >
          {/* Optional Artistic Brand Signature at TOP */}
          {product.brandPosition === 'top' && renderBrandSignature()}

          {/* SLIDE 1 */}
          {slideNumber === 1 && (
            <div className="flex min-h-0 flex-1 flex-col items-center justify-between gap-[4%]">
              {visibility.photo && (
                <div className="flex min-h-0 w-full flex-1 items-center justify-center">
                  <div
                    className="relative overflow-hidden"
                    style={getPhotoFrameBoxStyle(1)}
                  >
                    {slideImageUrl && !imgError ? (
                      <>
                        <img
                          src={slideImageUrl}
                          alt={product.name || 'تصویر محصول'}
                          referrerPolicy="no-referrer"
                          onError={() => setImgError(true)}
                          className="h-full w-full object-cover transition-transform duration-150"
                          style={imgStyle}
                        />
                        {renderPhotoOverlays()}
                      </>
                    ) : (
                      renderFallbackArt()
                    )}
                  </div>
                </div>
              )}

              {visibility.text && (
                <div className="w-full pt-0.5 pb-0.5 text-center">
                  <h3
                    className={`leading-[1.3] text-balance ${
                      isBold
                        ? 'font-display-fa text-[22px] sm:text-[25px]'
                        : 'text-[17px] font-extrabold sm:text-[19px]'
                    } ${product.name.trim() ? '' : 'opacity-45'}`}
                  >
                    {product.name.trim() || 'نام محصول'}
                  </h3>
                </div>
              )}
            </div>
          )}

          {/* SLIDE 2 */}
          {slideNumber === 2 && (
            <div className="flex min-h-0 flex-1 flex-col items-center justify-between gap-[3%]">
              {visibility.photo && (
                <div
                  className={`flex min-h-0 w-full flex-1 items-center justify-center ${
                    validSpecs.length > 0 ? 'max-h-[38%]' : 'max-h-[48%]'
                  }`}
                >
                  <div
                    className="relative overflow-hidden"
                    style={getPhotoFrameBoxStyle(2)}
                  >
                    {slideImageUrl && !imgError ? (
                      <>
                        <img
                          src={slideImageUrl}
                          alt={product.name || 'تصویر محصول'}
                          referrerPolicy="no-referrer"
                          onError={() => setImgError(true)}
                          className="h-full w-full object-cover"
                          style={imgStyle}
                        />
                        {renderPhotoOverlays()}
                      </>
                    ) : (
                      renderFallbackArt()
                    )}
                  </div>
                </div>
              )}

              {visibility.text && (
                <div className="w-full text-center">
                  <h3
                    className={`line-clamp-2 text-[13px] font-extrabold leading-snug text-balance sm:text-[14.5px] ${
                      product.name.trim() ? '' : 'opacity-45'
                    }`}
                  >
                    {product.name.trim() || 'نام محصول'}
                  </h3>
                  {product.unitLabel && (
                    <p
                      className="mt-0.5 text-[10px] font-semibold sm:text-[10.5px]"
                      style={{ color: theme.textSecondary }}
                    >
                      {product.unitLabel}
                    </p>
                  )}
                </div>
              )}

              {visibility.priceOrButton && (
                <div
                  className="flex w-full flex-col items-center justify-center rounded-[14px] px-4 py-3.5 text-center"
                  style={{
                    backgroundColor: theme.surfaceStrong,
                    border: `1px solid ${theme.border}`,
                  }}
                >
                  {discountPct && (
                    <span
                      className="text-[10px] font-bold sm:text-[10.5px]"
                      style={{ color: theme.accent }}
                    >
                      قیمت با {toPersianDigits(discountPct)}٪ تخفیف
                    </span>
                  )}

                  {discountPct && product.originalPrice && (
                    <span
                      className="tabular-fa mt-0.5 text-[11px] font-medium line-through opacity-70"
                      style={{ color: theme.textSecondary }}
                    >
                      {formatToman(product.originalPrice)} تومان
                    </span>
                  )}

                  <div
                    className={`tabular-fa mt-0.5 leading-none tracking-tight ${
                      isBold
                        ? 'font-display-fa text-[34px] sm:text-[40px]'
                        : 'text-[29px] font-black sm:text-[34px]'
                    } ${product.price.trim() ? '' : 'opacity-40'}`}
                  >
                    {product.price.trim() ? formatToman(product.price) : '—'}
                  </div>

                  <span
                    className={`mt-1 text-[10.5px] font-bold sm:text-[11.5px] ${
                      product.price.trim() ? '' : 'opacity-45'
                    }`}
                    style={{ color: theme.accent }}
                  >
                    تومان
                  </span>

                  {product.priceNote.trim() && (
                    <p
                      className="mt-1.5 line-clamp-2 text-[9px] leading-relaxed"
                      style={{ color: theme.textSecondary }}
                    >
                      {product.priceNote}
                    </p>
                  )}
                </div>
              )}

              {visibility.priceOrButton && validSpecs.length > 0 && (
                <div className="w-full pt-0.5">
                  {validSpecs.map((spec) => (
                    <div
                      key={spec.id}
                      className="flex items-center justify-between gap-2 py-1 text-[9.5px] sm:text-[10px]"
                      style={{ borderTop: `1px solid ${theme.border}` }}
                    >
                      <span
                        className="shrink-0 font-medium"
                        style={{ color: theme.textSecondary }}
                      >
                        {spec.label || 'ویژگی'}
                      </span>
                      <span className="tabular-fa truncate text-left font-bold">
                        {spec.value || '—'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SLIDE 3 */}
          {slideNumber === 3 && (
            <div className="flex min-h-0 flex-1 flex-col items-center justify-between gap-[3.5%]">
              {visibility.photo && (
                <div
                  className={`flex min-h-0 w-full flex-1 items-center justify-center ${
                    product.showQrCode ? 'max-h-[41%]' : 'max-h-[50%]'
                  }`}
                >
                  <div
                    className="relative overflow-hidden"
                    style={getPhotoFrameBoxStyle(3)}
                  >
                    {slideImageUrl && !imgError ? (
                      <>
                        <img
                          src={slideImageUrl}
                          alt={product.name || 'تصویر محصول'}
                          referrerPolicy="no-referrer"
                          onError={() => setImgError(true)}
                          className="h-full w-full object-cover"
                          style={imgStyle}
                        />
                        {renderPhotoOverlays()}
                      </>
                    ) : (
                      renderFallbackArt()
                    )}
                  </div>
                </div>
              )}

              {visibility.text && (
                <div className="w-full px-1 text-center">
                  <h3
                    className={`leading-[1.32] text-balance ${
                      isBold
                        ? 'font-display-fa text-[20px] sm:text-[23px]'
                        : 'text-[16px] font-extrabold sm:text-[17.5px]'
                    } ${product.ctaHeadline.trim() ? '' : 'opacity-45'}`}
                  >
                    {product.ctaHeadline.trim() || 'تیتر دعوت به سفارش'}
                  </h3>
                  {product.ctaSubtext.trim() && (
                    <p
                      className="mt-1 line-clamp-2 text-[9.5px] leading-relaxed sm:text-[10.5px]"
                      style={{ color: theme.textSecondary }}
                    >
                      {product.ctaSubtext}
                    </p>
                  )}
                </div>
              )}

              {visibility.priceOrButton && (
                <div className="w-full">
                  {safeBuyUrl ? (
                    <a
                      href={safeBuyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="flex w-full items-center justify-center gap-2 rounded-[12px] px-4 py-3 text-center transition-opacity hover:opacity-90"
                      style={{
                        backgroundColor: theme.accent,
                        color: theme.accentText,
                      }}
                    >
                      <ExternalLink className="h-4 w-4 shrink-0" />
                      <span className="truncate text-[12.5px] font-extrabold sm:text-[13.5px]">
                        {product.linkStickerLabel || 'سفارش آنلاین'}
                      </span>
                    </a>
                  ) : (
                    <div
                      className="flex w-full items-center justify-center gap-2 rounded-[12px] px-4 py-3 text-center"
                      style={{
                        backgroundColor: theme.accent,
                        color: theme.accentText,
                      }}
                    >
                      <ExternalLink className="h-4 w-4 shrink-0" />
                      <span className="truncate text-[12.5px] font-extrabold sm:text-[13.5px]">
                        {product.linkStickerLabel || 'سفارش آنلاین'}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {visibility.priceOrButton && product.showQrCode && (
                <div
                  className="flex w-full items-center justify-between gap-3 rounded-[12px] p-2"
                  style={{
                    backgroundColor: theme.surface,
                    border: `1px solid ${theme.border}`,
                  }}
                >
                  <div className="min-w-0 flex-1 text-right">
                    <p className="text-[9.5px] font-bold sm:text-[10px]">
                      اسکن سریع برای سفارش
                    </p>
                    {product.deliveryNote.trim() && (
                      <p
                        className="mt-0.5 line-clamp-2 text-[8.5px] leading-relaxed"
                        style={{ color: theme.textSecondary }}
                      >
                        {product.deliveryNote}
                      </p>
                    )}
                  </div>
                  <div className="flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-[8px] bg-white p-1">
                    {qrDataUrl ? (
                      <img
                        src={qrDataUrl}
                        alt="کد QR لینک خرید"
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <div className="h-full w-full rounded bg-stone-200" />
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Optional Artistic Brand Signature at BOTTOM */}
          {product.brandPosition === 'bottom' && renderBrandSignature()}
        </div>
      )}

      {/* Decorative Graphical Stickers Layer (Yas Brand Emblems & Pastry/Bread Elements) */}
      <SlideStickersOverlay
        stickers={product.stickers ?? []}
        slideNumber={slideNumber}
        visible={visibility.stickers}
        compact={compact}
        customLogoUrl={product.brandLogoUrl}
        customVectorSvg={product.brandLogoVectorSvg}
      />
    </div>
  );
};
