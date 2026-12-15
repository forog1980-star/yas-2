import React, { useId } from 'react';
import { DecorativeStickerItem, StickerKind } from '../types/story';
import {
  getStickerAssetUrl,
  getStickerMeta,
  isStickerVisibleOnSlide,
} from '../utils/stickerVectors';

interface StickerGraphicProps {
  kind: StickerKind;
  size?: number;
  className?: string;
}

/**
 * Renders crisp React SVG pastry & bread decorative elements.
 */
export const StickerGraphic: React.FC<StickerGraphicProps> = ({
  kind,
  size = 44,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const assetUrl = getStickerAssetUrl(kind);

  if (assetUrl) {
    return (
      <img
        src={assetUrl}
        alt=""
        aria-hidden="true"
        draggable={false}
        className={`object-contain select-none ${className}`}
        style={className.includes('w-full') ? undefined : { width: size, height: size }}
      />
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {kind === 'cake-slice' && (
        <>
          <defs>
            <linearGradient id={`${uid}-ck-sponge`} x1="26" y1="48" x2="94" y2="90" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F6D794" />
              <stop offset="100%" stopColor="#D9A354" />
            </linearGradient>
            <linearGradient id={`${uid}-ck-cream`} x1="24" y1="36" x2="96" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFDF8" />
              <stop offset="100%" stopColor="#EFE4D2" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="51" fill="#FFFDF8" fillOpacity="0.94" stroke="#DEC9A8" strokeWidth="2.2" />
          <ellipse cx="60" cy="91" rx="38" ry="6.5" fill="#E8DFD1" stroke="#6B4423" strokeWidth="2" />
          <path d="M26 56 L92 48 L92 86 L26 86 Z" fill={`url(#${uid}-ck-sponge)`} stroke="#6B4423" strokeWidth="2.3" strokeLinejoin="round" />
          <path d="M26 67 L92 62 L92 69 L26 73 Z" fill="#FFFDF8" />
          <path d="M26 73 L92 69 L92 73 L26 77 Z" fill="#C44569" />
          <path d="M26 56 L66 36 L92 48 L26 56 Z" fill={`url(#${uid}-ck-cream)`} stroke="#6B4423" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="48" cy="49" r="2.2" fill="#6E9A44" />
          <circle cx="59" cy="46" r="2" fill="#6E9A44" />
          <circle cx="72" cy="45" r="2.1" fill="#6E9A44" />
          <circle cx="64" cy="33" r="8.5" fill="#C43B5E" stroke="#7A1D35" strokeWidth="2" />
          <circle cx="61" cy="30" r="2.2" fill="#F8A5B8" fillOpacity="0.75" />
          <path d="M68 25 C73 21, 78 23, 75 29 C71 30, 68 28, 68 25 Z" fill="#2E7D32" stroke="#1B5E20" strokeWidth="1.3" />
        </>
      )}

      {kind === 'macaron-pair' && (
        <>
          <circle cx="60" cy="60" r="51" fill="#FFFDF8" fillOpacity="0.94" stroke="#DEC9A8" strokeWidth="2.2" />
          <g transform="translate(46 49) rotate(-14)">
            <rect x="-24" y="-12" width="48" height="11" rx="5.5" fill="#D4A373" stroke="#6B4423" strokeWidth="2" />
            <rect x="-22" y="-2" width="44" height="5" rx="2" fill="#FFF9EC" stroke="#6B4423" strokeWidth="1.4" />
            <rect x="-24" y="2" width="48" height="10" rx="5" fill="#C28E5C" stroke="#6B4423" strokeWidth="2" />
          </g>
          <g transform="translate(69 72) rotate(10)">
            <rect x="-25" y="-13" width="50" height="11.5" rx="5.8" fill="#E8B8A2" stroke="#7A4236" strokeWidth="2" />
            <rect x="-23" y="-2" width="46" height="5.2" rx="2" fill="#FFF8EE" stroke="#7A4236" strokeWidth="1.4" />
            <rect x="-25" y="2.5" width="50" height="10.5" rx="5.2" fill="#D99B82" stroke="#7A4236" strokeWidth="2" />
            <path d="M-13 -8 C-5 -10, 5 -10, 13 -8" fill="none" stroke="#FFF4E4" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        </>
      )}

      {kind === 'croissant' && (
        <>
          <defs>
            <linearGradient id={`${uid}-cr-main`} x1="20" y1="26" x2="102" y2="92" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F5C97B" />
              <stop offset="48%" stopColor="#D98A36" />
              <stop offset="100%" stopColor="#9A5319" />
            </linearGradient>
            <linearGradient id={`${uid}-cr-hi`} x1="36" y1="24" x2="80" y2="66" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FCE4B3" />
              <stop offset="100%" stopColor="#E49E48" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="51" fill="#FFFDF8" fillOpacity="0.94" stroke="#DEC9A8" strokeWidth="2.2" />
          <circle cx="60" cy="60" r="45" fill="none" stroke="#C89B5B" strokeOpacity="0.35" strokeWidth="1.1" strokeDasharray="3 3" />
          <path d="M23 76 C19 64, 24 47, 36 39 C46 32, 74 32, 84 39 C96 47, 101 64, 97 76 C93 84, 83 84, 78 78 C72 71, 67 69, 60 69 C53 69, 48 71, 42 78 C37 84, 27 84, 23 76 Z" fill={`url(#${uid}-cr-main)`} stroke="#6B3710" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M44 36 C51 28, 69 28, 76 36 C80 48, 78 63, 73 72 C65 69, 55 69, 47 72 C42 63, 40 48, 44 36 Z" fill={`url(#${uid}-cr-hi)`} stroke="#6B3710" strokeWidth="2.3" strokeLinejoin="round" />
          <path d="M35 42 C31 53, 33 65, 39 74" fill="none" stroke="#6B3710" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M85 42 C89 53, 87 65, 81 74" fill="none" stroke="#6B3710" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M27 56 C24 63, 25 71, 29 76" fill="none" stroke="#6B3710" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M93 56 C96 63, 95 71, 91 76" fill="none" stroke="#6B3710" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M51 39 C56 35, 64 35, 69 39" fill="none" stroke="#FFF6E2" strokeWidth="2.4" strokeLinecap="round" strokeOpacity="0.85" />
          <path d="M52 50 C57 47, 63 47, 68 50" fill="none" stroke="#FFF6E2" strokeWidth="1.8" strokeLinecap="round" strokeOpacity="0.65" />
          <path d="M38 48 C36 53, 37 59, 39 63" fill="none" stroke="#FCE6BE" strokeWidth="1.8" strokeLinecap="round" strokeOpacity="0.7" />
        </>
      )}

      {kind === 'wheat-sheaf' && (
        <>
          <defs>
            <linearGradient id={`${uid}-wh-grain`} x1="30" y1="16" x2="90" y2="98" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F6DA98" />
              <stop offset="55%" stopColor="#D29E47" />
              <stop offset="100%" stopColor="#9A6B23" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="51" fill="#FFFDF8" fillOpacity="0.92" stroke="#D8C299" strokeWidth="2.2" />
          <path d="M36 100 C44 82, 54 62, 65 24" fill="none" stroke="#8F6321" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M46 100 C55 86, 66 72, 82 40" fill="none" stroke="#9B6E29" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="64" cy="23" rx="4.6" ry="8.5" transform="rotate(14 64 23)" fill={`url(#${uid}-wh-grain)`} stroke="#754D14" strokeWidth="1.5" />
          <ellipse cx="54" cy="33" rx="4.8" ry="9" transform="rotate(-24 54 33)" fill={`url(#${uid}-wh-grain)`} stroke="#754D14" strokeWidth="1.5" />
          <ellipse cx="69" cy="37" rx="4.8" ry="9" transform="rotate(34 69 37)" fill={`url(#${uid}-wh-grain)`} stroke="#754D14" strokeWidth="1.5" />
          <ellipse cx="48" cy="48" rx="5" ry="9.5" transform="rotate(-24 48 48)" fill={`url(#${uid}-wh-grain)`} stroke="#754D14" strokeWidth="1.5" />
          <ellipse cx="64" cy="52" rx="5" ry="9.5" transform="rotate(34 64 52)" fill={`url(#${uid}-wh-grain)`} stroke="#754D14" strokeWidth="1.5" />
          <ellipse cx="43" cy="64" rx="5" ry="9.5" transform="rotate(-22 43 64)" fill={`url(#${uid}-wh-grain)`} stroke="#754D14" strokeWidth="1.5" />
          <ellipse cx="59" cy="68" rx="5" ry="9.5" transform="rotate(34 59 68)" fill={`url(#${uid}-wh-grain)`} stroke="#754D14" strokeWidth="1.5" />
          <ellipse cx="83" cy="39" rx="4" ry="7.4" transform="rotate(26 83 39)" fill={`url(#${uid}-wh-grain)`} stroke="#754D14" strokeWidth="1.4" />
          <ellipse cx="75" cy="54" rx="4.2" ry="7.8" transform="rotate(42 75 54)" fill={`url(#${uid}-wh-grain)`} stroke="#754D14" strokeWidth="1.4" />
          <ellipse cx="70" cy="70" rx="4.2" ry="7.8" transform="rotate(46 70 70)" fill={`url(#${uid}-wh-grain)`} stroke="#754D14" strokeWidth="1.4" />
          <path d="M66 15 L69 9 M50 25 L46 18 M75 30 L81 24 M86 32 L92 26" stroke="#B68635" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M37 86 C45 83, 52 85, 57 90" fill="none" stroke="#B8794B" strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}

      {kind === 'sourdough-loaf' && (
        <>
          <defs>
            <linearGradient id={`${uid}-sd-crust`} x1="20" y1="30" x2="98" y2="92" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E7B374" />
              <stop offset="52%" stopColor="#B97335" />
              <stop offset="100%" stopColor="#764118" />
            </linearGradient>
            <linearGradient id={`${uid}-sd-crumb`} x1="40" y1="42" x2="78" y2="68" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF5DE" />
              <stop offset="100%" stopColor="#E8C690" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="51" fill="#FFFDF8" fillOpacity="0.94" stroke="#DEC9A8" strokeWidth="2.2" />
          <ellipse cx="60" cy="87" rx="37" ry="6" fill="#5C3618" fillOpacity="0.16" />
          <path d="M21 76 C21 48, 37 33, 60 33 C83 33, 99 48, 99 76 C99 83, 91 87, 60 87 C29 87, 21 83, 21 76 Z" fill={`url(#${uid}-sd-crust)`} stroke="#5E3112" strokeWidth="2.5" strokeLinejoin="round" />
          <ellipse cx="59" cy="46" rx="23" ry="9" fill="#FFF9EC" fillOpacity="0.26" />
          <path d="M39 51 C47 45, 57 44, 66 49 C57 54, 47 56, 39 51 Z" fill={`url(#${uid}-sd-crumb)`} stroke="#6D3915" strokeWidth="1.8" />
          <path d="M47 64 C57 58, 70 57, 81 62 C70 68, 57 69, 47 64 Z" fill={`url(#${uid}-sd-crumb)`} stroke="#6D3915" strokeWidth="1.8" />
          <path d="M31 66 C35 62, 41 61, 45 63" fill="none" stroke="#FCE7C4" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.7" />
          <path d="M46 25 C44 21, 48 18, 46 14" fill="none" stroke="#B97A42" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.72" />
          <path d="M60 23 C58 18, 62 15, 60 11" fill="none" stroke="#B97A42" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.82" />
          <path d="M74 25 C72 21, 76 18, 74 14" fill="none" stroke="#B97A42" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.72" />
        </>
      )}
    </svg>
  );
};

interface SlideStickersOverlayProps {
  stickers: DecorativeStickerItem[];
  slideNumber: 1 | 2 | 3;
  visible?: boolean;
  compact?: boolean;
}

export const SlideStickersOverlay: React.FC<SlideStickersOverlayProps> = ({
  stickers,
  slideNumber,
  visible = true,
  compact = false,
}) => {
  if (!visible || !stickers || stickers.length === 0) return null;

  const activeItems = stickers.filter((s) =>
    isStickerVisibleOnSlide(s, slideNumber)
  );
  if (activeItems.length === 0) return null;

  return (
    <div
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
      aria-hidden="true"
    >
      {activeItems.map((sticker) => {
        const meta = getStickerMeta(sticker.kind);
        const baseWidthPct = compact ? 18.5 : 20.5;
        return (
          <div
            key={sticker.id}
            title={meta.label}
            className="absolute will-change-transform"
            style={{
              left: `${sticker.x}%`,
              top: `${sticker.y}%`,
              width: `${baseWidthPct}%`,
              aspectRatio: '1 / 1',
              opacity: Math.max(0.15, Math.min(1, sticker.opacity / 100)),
              transform: `translate(-50%, -50%) scale(${sticker.scale}) rotate(${sticker.rotation}deg)`,
              filter: 'drop-shadow(0 3px 6px rgba(23, 23, 21, 0.22))',
            }}
          >
            <StickerGraphic
              kind={sticker.kind}
              size={120}
              className="h-full w-full"
            />
          </div>
        );
      })}
    </div>
  );
};
