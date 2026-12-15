import QRCode from 'qrcode';
import {
  ComputedSlideTheme,
  ComputedStoryPalette,
  GlowPosition,
  LayerVisibilityConfig,
  LightDirection,
  PhotoBorderStyle,
  PhotoShape,
  SlideImageTransform,
  StoryFrameStyle,
  StoryProduct,
} from '../types/story';
import { getSlideImageUrl, resolveSlideTransform } from '../data/presets';
import { getSlideTheme, hexToRgba, mixHexColors } from './colorExtractor';
import {
  calculateDiscountPercent,
  formatToman,
  getSafeHttpUrl,
  toPersianDigits,
} from './persian';
import {
  getStickerAssetUrl,
  getStickerStandaloneSvg,
  isStickerVisibleOnSlide,
} from './stickerVectors';
import { getBrandEmblemAssetUrl } from '../components/EmeraldGem';

const STORY_WIDTH = 1080;
const STORY_HEIGHT = 1920;

const DEFAULT_VISIBILITY: LayerVisibilityConfig = {
  background: true,
  frame: true,
  brand: true,
  photo: true,
  stickers: true,
  text: true,
  priceOrButton: true,
};

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function imageUrlToDataUrl(
  src: string,
  preserveAlpha = false
): Promise<string | null> {
  if (!src) return null;
  if (src.startsWith('data:image/')) return src;
  const img = await loadImage(src);
  if (!img) return null;
  try {
    const maxDim = 1080;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const usePng = preserveAlpha || /\.png($|\?)/i.test(src);
    return usePng
      ? canvas.toDataURL('image/png')
      : canvas.toDataURL('image/jpeg', 0.88);
  } catch {
    return null;
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawArchRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  bottomRadius: number
) {
  const topR = Math.min(w / 2, h * 0.55);
  const botR = Math.min(bottomRadius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x, y + topR);
  ctx.arcTo(x, y, x + topR, y, topR);
  ctx.lineTo(x + w - topR, y);
  ctx.arcTo(x + w, y, x + w, y + topR, topR);
  ctx.lineTo(x + w, y + h - botR);
  ctx.arcTo(x + w, y + h, x + w - botR, y + h, botR);
  ctx.lineTo(x + botR, y + h);
  ctx.arcTo(x, y + h, x, y + h - botR, botR);
  ctx.closePath();
}

interface FittedPhotoBox {
  x: number;
  y: number;
  w: number;
  h: number;
  radius: number;
  isArch: boolean;
}

function fitPhotoBox(
  slotX: number,
  slotY: number,
  slotW: number,
  slotH: number,
  shape: PhotoShape,
  baseRadius: number
): FittedPhotoBox {
  if (shape === 'auto') {
    return { x: slotX, y: slotY, w: slotW, h: slotH, radius: baseRadius, isArch: false };
  }

  const ratioMap: Record<Exclude<PhotoShape, 'auto'>, number> = {
    square: 1,
    rectangle: 4 / 3,
    portrait: 3 / 4,
    arch: 4 / 5,
    circle: 1,
  };
  const targetRatio = ratioMap[shape];
  const shrink = shape === 'circle' || shape === 'portrait' ? 0.92 : 1;

  let w = slotW * shrink;
  let h = w / targetRatio;
  if (h > slotH) {
    h = slotH;
    w = h * targetRatio;
  }

  return {
    x: slotX + (slotW - w) / 2,
    y: slotY + (slotH - h) / 2,
    w,
    h,
    radius: shape === 'circle' ? Math.min(w, h) / 2 : baseRadius,
    isArch: shape === 'arch',
  };
}

function tracePhotoBoxPath(ctx: CanvasRenderingContext2D, box: FittedPhotoBox) {
  if (box.isArch) {
    drawArchRect(ctx, box.x, box.y, box.w, box.h, 38);
  } else {
    drawRoundedRect(ctx, box.x, box.y, box.w, box.h, box.radius);
  }
}

function strokePhotoBoxBorder(
  ctx: CanvasRenderingContext2D,
  box: FittedPhotoBox,
  borderStyle: PhotoBorderStyle,
  themeBorder: string
) {
  if (borderStyle === 'none') return;
  ctx.save();
  tracePhotoBoxPath(ctx, box);
  if (borderStyle === 'double') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = themeBorder;
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (borderStyle === 'thick') {
    ctx.strokeStyle = themeBorder;
    ctx.lineWidth = 8;
    ctx.stroke();
  } else {
    ctx.strokeStyle = themeBorder;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Fallback geometric emblem on Canvas 2D if brand image fails to load.
 */
function drawYasEmblem(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  size: number
) {
  const r = size / 2;
  ctx.save();
  ctx.translate(centerX, centerY);

  ctx.beginPath();
  ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 253, 248, 0.94)';
  ctx.fill();
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = Math.max(1.5, size * 0.05);
  ctx.stroke();

  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 5);
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.45, r * 0.17, r * 0.31, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#B8794B';
    ctx.fill();
    ctx.strokeStyle = '#7E4D29';
    ctx.lineWidth = Math.max(1, size * 0.025);
    ctx.stroke();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
  ctx.fillStyle = '#F5D78E';
  ctx.fill();
  ctx.strokeStyle = '#8F6321';
  ctx.lineWidth = Math.max(1, size * 0.03);
  ctx.stroke();

  ctx.restore();
}

function drawBrandSignature(
  ctx: CanvasRenderingContext2D,
  product: StoryProduct,
  theme: ComputedSlideTheme,
  centerY: number,
  gemImg: HTMLImageElement | null
) {
  const showName = product.showBrandSignature;
  const showGem = product.showEmeraldGem;
  if (!showName && !showGem) return;

  ctx.save();
  ctx.direction = 'rtl';
  ctx.font = '800 34px Vazirmatn, sans-serif';
  const label = product.shopName || 'شیرینی یاس';
  const textWidth = showName ? ctx.measureText(label).width : 0;
  const gemWidth = showGem ? 48 : 0;
  const gap = showName && showGem ? 16 : 0;
  const totalWidth = textWidth + gemWidth + gap;

  const centerX = STORY_WIDTH / 2;
  const leftEdge = centerX - totalWidth / 2;
  const rightEdge = centerX + totalWidth / 2;

  // Tapered flanking hairlines
  const lineColor = theme.isDark ? 'rgba(255,255,255,0.36)' : theme.border;
  const lineMargin = 28;
  const outerPad = 96;

  if (leftEdge - lineMargin > outerPad) {
    const gradL = ctx.createLinearGradient(outerPad, centerY, leftEdge - lineMargin, centerY);
    gradL.addColorStop(0, 'rgba(255,255,255,0)');
    gradL.addColorStop(1, lineColor);
    ctx.strokeStyle = gradL;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(outerPad, centerY);
    ctx.lineTo(leftEdge - lineMargin, centerY);
    ctx.stroke();
  }

  if (STORY_WIDTH - outerPad > rightEdge + lineMargin) {
    const gradR = ctx.createLinearGradient(
      rightEdge + lineMargin,
      centerY,
      STORY_WIDTH - outerPad,
      centerY
    );
    gradR.addColorStop(0, lineColor);
    gradR.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = gradR;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rightEdge + lineMargin, centerY);
    ctx.lineTo(STORY_WIDTH - outerPad, centerY);
    ctx.stroke();
  }

  // In RTL, brand emblem sits on the right side of the lockup, brand text to its left
  if (showGem) {
    const gemCenterX = showName ? rightEdge - gemWidth / 2 : centerX;
    if (gemImg) {
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 2;
      ctx.beginPath();
      ctx.arc(gemCenterX, centerY, gemWidth / 2, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(
        gemImg,
        gemCenterX - gemWidth / 2,
        centerY - gemWidth / 2,
        gemWidth,
        gemWidth
      );
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.arc(gemCenterX, centerY, gemWidth / 2, 0, Math.PI * 2);
      ctx.strokeStyle = '#C9963B';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    } else {
      drawYasEmblem(ctx, gemCenterX, centerY, gemWidth);
    }
  }

  if (showName) {
    ctx.fillStyle = theme.textPrimary;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    const textCenterX = showGem ? leftEdge + textWidth / 2 : centerX;
    ctx.fillText(label, textCenterX, centerY + 2);
  }

  ctx.restore();
}

function drawFullFrameBrandLockup(
  ctx: CanvasRenderingContext2D,
  product: StoryProduct,
  centerY: number,
  gemImg: HTMLImageElement | null
) {
  const showName = product.showBrandSignature;
  const showGem = product.showEmeraldGem;
  if (!showName && !showGem) return;

  ctx.save();
  ctx.direction = 'rtl';
  ctx.font = '800 36px Vazirmatn, sans-serif';
  const label = product.shopName || 'شیرینی یاس';
  const textWidth = showName ? ctx.measureText(label).width : 0;
  const gemWidth = showGem ? 62 : 0;
  const gap = showName && showGem ? 18 : 0;
  const totalWidth = textWidth + gemWidth + gap;

  const centerX = STORY_WIDTH / 2;
  const leftEdge = centerX - totalWidth / 2;
  const rightEdge = centerX + totalWidth / 2;
  const lineMargin = 28;
  const outerPad = 86;

  if (leftEdge - lineMargin > outerPad) {
    const gradL = ctx.createLinearGradient(outerPad, centerY, leftEdge - lineMargin, centerY);
    gradL.addColorStop(0, 'rgba(244, 212, 132, 0)');
    gradL.addColorStop(1, 'rgba(244, 212, 132, 0.72)');
    ctx.strokeStyle = gradL;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(outerPad, centerY);
    ctx.lineTo(leftEdge - lineMargin, centerY);
    ctx.stroke();
  }

  if (STORY_WIDTH - outerPad > rightEdge + lineMargin) {
    const gradR = ctx.createLinearGradient(
      rightEdge + lineMargin,
      centerY,
      STORY_WIDTH - outerPad,
      centerY
    );
    gradR.addColorStop(0, 'rgba(244, 212, 132, 0.72)');
    gradR.addColorStop(1, 'rgba(244, 212, 132, 0)');
    ctx.strokeStyle = gradR;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(rightEdge + lineMargin, centerY);
    ctx.lineTo(STORY_WIDTH - outerPad, centerY);
    ctx.stroke();
  }

  if (showGem) {
    const gemCenterX = showName ? rightEdge - gemWidth / 2 : centerX;
    if (gemImg) {
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 4;
      ctx.beginPath();
      ctx.arc(gemCenterX, centerY, gemWidth / 2, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(
        gemImg,
        gemCenterX - gemWidth / 2,
        centerY - gemWidth / 2,
        gemWidth,
        gemWidth
      );
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.arc(gemCenterX, centerY, gemWidth / 2, 0, Math.PI * 2);
      ctx.strokeStyle = '#F4D484';
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.restore();
    } else {
      drawYasEmblem(ctx, gemCenterX, centerY, gemWidth);
    }
  }

  if (showName) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = '#FFFFFF';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    const textCenterX = showGem ? leftEdge + textWidth / 2 : centerX;
    ctx.fillText(label, textCenterX, centerY + 2);
  }

  ctx.restore();
}

const LIGHT_POS_RATIO: Record<LightDirection, [number, number]> = {
  'top-right': [0.82, 0.14],
  'top-left': [0.18, 0.14],
  'top-center': [0.5, 0.1],
  center: [0.5, 0.48],
  bottom: [0.5, 0.88],
};

const GLOW_POS_RATIO: Record<GlowPosition, [number, number]> = {
  'top-right': [0.84, 0.12],
  'top-left': [0.16, 0.12],
  center: [0.5, 0.44],
  bottom: [0.5, 0.88],
};

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  rawT: SlideImageTransform,
  isArch = false
) {
  const t = resolveSlideTransform(rawT);
  const box: FittedPhotoBox = { x, y, w, h, radius, isArch };

  // Drop shadow behind rounded photo card (drawn before clipping)
  if (t.shadowBlur > 0 && t.shadowOpacity > 0 && radius >= 0 && w < STORY_WIDTH) {
    ctx.save();
    ctx.shadowColor = hexToRgba(t.shadowColor, t.shadowOpacity / 100);
    ctx.shadowBlur = t.shadowBlur * 2.8;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = t.shadowOffsetY * 2.8;
    ctx.fillStyle = '#000000';
    tracePhotoBoxPath(ctx, box);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  tracePhotoBoxPath(ctx, box);
  ctx.clip();

  const imgRatio = img.width / img.height;
  const boxRatio = w / h;

  let drawW = w;
  let drawH = h;
  if (imgRatio > boxRatio) {
    drawH = h * t.zoom;
    drawW = drawH * imgRatio;
  } else {
    drawW = w * t.zoom;
    drawH = drawW / imgRatio;
  }

  const shiftX = (t.offsetX / 100) * w * 0.55;
  const shiftY = (t.offsetY / 100) * h * 0.55;
  const drawX = x + (w - drawW) / 2 + shiftX;
  const drawY = y + (h - drawH) / 2 + shiftY;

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

  ctx.filter = filterParts.join(' ');
  ctx.drawImage(img, drawX, drawY, drawW, drawH);
  ctx.filter = 'none';

  // Warmth / coolness color wash
  if (t.warmth !== 0) {
    ctx.save();
    ctx.globalCompositeOperation = t.warmth > 0 ? 'soft-light' : 'color';
    ctx.fillStyle =
      t.warmth > 0
        ? `rgba(255, 190, 95, ${((t.warmth / 45) * 0.14).toFixed(3)})`
        : `rgba(155, 210, 255, ${((Math.abs(t.warmth) / 30) * 0.12).toFixed(3)})`;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }

  // Studio Spotlight / Light Beam overlay
  if (t.lightIntensity > 0) {
    const [rx, ry] = LIGHT_POS_RATIO[t.lightAngle] ?? [0.82, 0.14];
    const lx = x + w * rx;
    const ly = y + h * ry;
    const rad = Math.max(w, h) * 0.82;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const spot = ctx.createRadialGradient(lx, ly, 12, lx, ly, rad);
    spot.addColorStop(0, hexToRgba(t.lightColor, (t.lightIntensity / 100) * 0.72));
    spot.addColorStop(0.44, hexToRgba(t.lightColor, (t.lightIntensity / 100) * 0.22));
    spot.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = spot;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }

  // Photo Edge Vignette
  if (t.vignette > 0) {
    const cx = x + w / 2;
    const cy = y + h / 2;
    const outerR = Math.hypot(w / 2, h / 2);
    const vig = ctx.createRadialGradient(cx, cy, outerR * 0.42, cx, cy, outerR);
    vig.addColorStop(0, 'rgba(12, 8, 5, 0)');
    vig.addColorStop(1, `rgba(12, 8, 5, ${((t.vignette / 100) * 0.82).toFixed(3)})`);
    ctx.fillStyle = vig;
    ctx.fillRect(x, y, w, h);
  }

  ctx.restore();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 4
): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  const words = trimmed.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) {
        break;
      }
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 3
): number {
  const lines = wrapLines(ctx, text, maxWidth, maxLines);
  lines.forEach((line, i) => {
    ctx.fillText(line, x, y + i * lineHeight);
  });
  return y + lines.length * lineHeight;
}

function drawBackgroundAndFrame(
  ctx: CanvasRenderingContext2D,
  theme: ComputedSlideTheme,
  visibility: LayerVisibilityConfig,
  frameStyle: StoryFrameStyle = 'single'
) {
  if (visibility.background) {
    const midStop = Math.max(0.15, Math.min(0.85, theme.gradientMidpoint / 100));
    const midColor = theme.bgMid ?? mixHexColors(theme.bgStart, theme.bgEnd, 0.5);

    let grad: CanvasGradient;
    if (theme.gradientType === 'radial') {
      grad = ctx.createRadialGradient(
        STORY_WIDTH * 0.5,
        STORY_HEIGHT * 0.34,
        24,
        STORY_WIDTH * 0.5,
        STORY_HEIGHT * 0.34,
        STORY_HEIGHT * 0.74
      );
    } else {
      const rad = ((theme.gradientAngle - 90) * Math.PI) / 180;
      const dx = Math.cos(rad);
      const dy = Math.sin(rad);
      const halfLen =
        (Math.abs(dx) * STORY_WIDTH + Math.abs(dy) * STORY_HEIGHT) / 2;
      const cx = STORY_WIDTH / 2;
      const cy = STORY_HEIGHT / 2;
      grad = ctx.createLinearGradient(
        cx - dx * halfLen,
        cy - dy * halfLen,
        cx + dx * halfLen,
        cy + dy * halfLen
      );
    }

    grad.addColorStop(0, theme.bgStart);
    grad.addColorStop(midStop, midColor);
    grad.addColorStop(1, theme.bgEnd);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);

    if (theme.softGlow && theme.glowIntensity > 0) {
      const [gxRatio, gyRatio] = GLOW_POS_RATIO[theme.glowPosition] ?? [0.84, 0.12];
      const gx = STORY_WIDTH * gxRatio;
      const gy = STORY_HEIGHT * gyRatio;
      const glowAlpha =
        (theme.glowIntensity / 100) * (theme.isDark ? 0.48 : 0.72);
      ctx.save();
      const radial = ctx.createRadialGradient(gx, gy, 36, gx, gy, 880);
      radial.addColorStop(0, hexToRgba(theme.glowColor, glowAlpha));
      radial.addColorStop(0.38, hexToRgba(theme.glowColor, glowAlpha * 0.28));
      radial.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = radial;
      ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
      ctx.restore();
    }

    if (theme.bgVignette > 0) {
      ctx.save();
      const vig = ctx.createRadialGradient(
        STORY_WIDTH * 0.5,
        STORY_HEIGHT * 0.48,
        STORY_WIDTH * 0.35,
        STORY_WIDTH * 0.5,
        STORY_HEIGHT * 0.48,
        STORY_HEIGHT * 0.65
      );
      vig.addColorStop(0, 'rgba(12, 8, 5, 0)');
      vig.addColorStop(
        1,
        `rgba(12, 8, 5, ${((theme.bgVignette / 100) * 0.72).toFixed(3)})`
      );
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
      ctx.restore();
    }
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
  }

  if (visibility.frame && frameStyle !== 'none') {
    ctx.save();
    ctx.strokeStyle = theme.frameBorder;
    ctx.lineWidth = frameStyle === 'bold' ? 8 : 4;
    if (frameStyle === 'dashed') {
      ctx.setLineDash([16, 12]);
    }
    drawRoundedRect(ctx, 44, 44, STORY_WIDTH - 88, STORY_HEIGHT - 88, 38);
    ctx.stroke();

    if (frameStyle === 'double') {
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 2.5;
      drawRoundedRect(ctx, 58, 58, STORY_WIDTH - 116, STORY_HEIGHT - 116, 28);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export async function renderSlideToCanvas(
  slideNumber: 1 | 2 | 3,
  product: StoryProduct,
  theme: ComputedSlideTheme,
  visibility: LayerVisibilityConfig = DEFAULT_VISIBILITY
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts) {
    await document.fonts.ready;
  }

  const canvas = document.createElement('canvas');
  canvas.width = STORY_WIDTH;
  canvas.height = STORY_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const slideImageSrc = getSlideImageUrl(product, slideNumber);
  const emblemUrl = getBrandEmblemAssetUrl(product.brandLogoUrl);
  const [productImg, gemImg] = await Promise.all([
    loadImage(slideImageSrc),
    product.showEmeraldGem && emblemUrl ? loadImage(emblemUrl) : Promise.resolve(null),
  ]);
  const t = resolveSlideTransform(product.slideTransforms?.[slideNumber]);
  const imgRadius = Math.round(Math.max(0, Math.min(36, t.radius)) * 2.8);

  const showBrandBlock =
    visibility.brand && (product.showBrandSignature || product.showEmeraldGem);
  const topBrandShift = showBrandBlock && product.brandPosition === 'top' ? 88 : 0;
  const bottomBrandReserve =
    showBrandBlock && product.brandPosition === 'bottom' ? 88 : 0;

  const activeStickers = visibility.stickers
    ? (product.stickers ?? []).filter((s) =>
        isStickerVisibleOnSlide(s, slideNumber)
      )
    : [];

  const onlyPhotoVisible =
    visibility.photo &&
    !visibility.background &&
    !visibility.frame &&
    !showBrandBlock &&
    activeStickers.length === 0 &&
    !visibility.text &&
    !visibility.priceOrButton;

  if (onlyPhotoVisible && productImg) {
    drawCoverImage(ctx, productImg, 0, 0, STORY_WIDTH, STORY_HEIGHT, 0, t);
    return canvas;
  }

  const isFullFrame = Boolean(t.fullFrame) && !onlyPhotoVisible;
  const frameStyle: StoryFrameStyle = product.storyFrameStyle ?? 'single';
  const photoShape: PhotoShape = t.photoShape ?? 'auto';
  const photoBorder: PhotoBorderStyle = t.photoBorder ?? 'thin';

  if (isFullFrame) {
    // Full-bleed background fallback + full-canvas photo
    drawBackgroundAndFrame(ctx, theme, { ...visibility, frame: false }, 'none');
    if (visibility.photo && productImg) {
      drawCoverImage(ctx, productImg, 0, 0, STORY_WIDTH, STORY_HEIGHT, 0, t);
    }

    // Smooth dark bottom gradient shadow scrim
    const scrimTop = Math.round(STORY_HEIGHT * 0.38);
    const scrim = ctx.createLinearGradient(0, STORY_HEIGHT, 0, scrimTop);
    scrim.addColorStop(0, 'rgba(16, 7, 11, 0.90)');
    scrim.addColorStop(0.36, 'rgba(16, 7, 11, 0.66)');
    scrim.addColorStop(0.68, 'rgba(16, 7, 11, 0.24)');
    scrim.addColorStop(1, 'rgba(16, 7, 11, 0)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, scrimTop, STORY_WIDTH, STORY_HEIGHT - scrimTop);

    const brandCenterY = STORY_HEIGHT - 148;
    const contentBottomY = showBrandBlock ? brandCenterY - 78 : STORY_HEIGHT - 140;

    // FULL-FRAME SLIDE 1
    if (slideNumber === 1) {
      if (visibility.text && product.name.trim()) {
        ctx.save();
        ctx.direction = 'rtl';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillStyle = '#FFFFFF';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.82)';
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 6;
        ctx.font =
          product.visualStyle === 'bold'
            ? '400 94px Lalezar, Vazirmatn, sans-serif'
            : '800 72px Vazirmatn, sans-serif';
        const lines = wrapLines(ctx, product.name, STORY_WIDTH - 170, 2);
        const lineH = product.visualStyle === 'bold' ? 102 : 92;
        lines.forEach((line, idx) => {
          const y = contentBottomY - (lines.length - 1 - idx) * lineH;
          ctx.fillText(line, STORY_WIDTH / 2, y);
        });
        ctx.restore();
      }
      if (showBrandBlock) {
        drawFullFrameBrandLockup(ctx, product, brandCenterY, gemImg);
      }
    }

    // FULL-FRAME SLIDE 2
    if (slideNumber === 2) {
      const validSpecs = product.showSpecs
        ? product.specs.filter((s) => s.label.trim() || s.value.trim()).slice(0, 4)
        : [];
      const specsH = validSpecs.length > 0 ? validSpecs.length * 64 + 36 : 0;
      const hasPriceNote = Boolean(product.priceNote.trim());
      const discountPct = calculateDiscountPercent(product.price, product.originalPrice);
      const priceBoxH = hasPriceNote ? 350 : 308;
      let cursorBottom = contentBottomY;

      if (visibility.priceOrButton && validSpecs.length > 0) {
        const specsTop = cursorBottom - specsH;
        ctx.save();
        ctx.fillStyle = 'rgba(16, 7, 11, 0.48)';
        drawRoundedRect(ctx, 86, specsTop, STORY_WIDTH - 172, specsH, 26);
        ctx.fill();
        ctx.direction = 'rtl';
        ctx.textBaseline = 'middle';
        validSpecs.forEach((spec, idx) => {
          const rowY = specsTop + 18 + idx * 64;
          if (idx > 0) {
            ctx.strokeStyle = 'rgba(255,255,255,0.16)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(116, rowY);
            ctx.lineTo(STORY_WIDTH - 116, rowY);
            ctx.stroke();
          }
          ctx.textAlign = 'right';
          ctx.fillStyle = 'rgba(255,255,255,0.78)';
          ctx.font = '500 26px Vazirmatn, sans-serif';
          ctx.fillText(spec.label || 'ویژگی', STORY_WIDTH - 116, rowY + 32);
          ctx.textAlign = 'left';
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 28px Vazirmatn, sans-serif';
          ctx.fillText(spec.value || '—', 116, rowY + 32);
        });
        ctx.restore();
        cursorBottom = specsTop - 28;
      }

      if (visibility.priceOrButton) {
        const priceBoxY = cursorBottom - priceBoxH;
        const priceBoxX = 86;
        const priceBoxW = STORY_WIDTH - 172;
        ctx.save();
        ctx.fillStyle = 'rgba(18, 7, 12, 0.58)';
        drawRoundedRect(ctx, priceBoxX, priceBoxY, priceBoxW, priceBoxH, 36);
        ctx.fill();
        ctx.strokeStyle = 'rgba(244, 212, 132, 0.48)';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.direction = 'rtl';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        if (discountPct) {
          ctx.fillStyle = '#F4D484';
          ctx.font = '700 30px Vazirmatn, sans-serif';
          ctx.fillText(
            `قیمت با ${toPersianDigits(discountPct)}٪ تخفیف`,
            STORY_WIDTH / 2,
            priceBoxY + 50
          );
        }
        if (discountPct && product.originalPrice) {
          const oldText = `${formatToman(product.originalPrice)} تومان`;
          ctx.fillStyle = 'rgba(255,255,255,0.72)';
          ctx.font = '500 34px Vazirmatn, sans-serif';
          ctx.fillText(oldText, STORY_WIDTH / 2, priceBoxY + 98);
          const metrics = ctx.measureText(oldText);
          ctx.strokeStyle = 'rgba(255,255,255,0.72)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(STORY_WIDTH / 2 - metrics.width / 2 - 12, priceBoxY + 98);
          ctx.lineTo(STORY_WIDTH / 2 + metrics.width / 2 + 12, priceBoxY + 98);
          ctx.stroke();
        }
        const formattedPrice = product.price.trim() ? formatToman(product.price) : '—';
        ctx.fillStyle = '#FFFFFF';
        ctx.font =
          product.visualStyle === 'bold'
            ? '400 120px Lalezar, Vazirmatn, sans-serif'
            : '900 108px Vazirmatn, sans-serif';
        ctx.fillText(
          formattedPrice,
          STORY_WIDTH / 2,
          discountPct ? priceBoxY + 186 : priceBoxY + 136
        );
        ctx.fillStyle = '#F4D484';
        ctx.font = '700 36px Vazirmatn, sans-serif';
        ctx.fillText(
          'تومان',
          STORY_WIDTH / 2,
          discountPct ? priceBoxY + 262 : priceBoxY + 226
        );
        if (hasPriceNote) {
          ctx.fillStyle = 'rgba(255,255,255,0.82)';
          ctx.font = '400 24px Vazirmatn, sans-serif';
          ctx.fillText(product.priceNote, STORY_WIDTH / 2, priceBoxY + 314);
        }
        ctx.restore();
        cursorBottom = priceBoxY - 34;
      }

      if (visibility.text) {
        ctx.save();
        ctx.direction = 'rtl';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 4;
        if (product.unitLabel.trim()) {
          ctx.fillStyle = 'rgba(255,255,255,0.88)';
          ctx.font = '600 32px Vazirmatn, sans-serif';
          ctx.fillText(product.unitLabel, STORY_WIDTH / 2, cursorBottom);
          cursorBottom -= 46;
        }
        if (product.name.trim()) {
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '800 54px Vazirmatn, sans-serif';
          const lines = wrapLines(ctx, product.name, STORY_WIDTH - 170, 2);
          lines.forEach((line, idx) => {
            ctx.fillText(
              line,
              STORY_WIDTH / 2,
              cursorBottom - (lines.length - 1 - idx) * 68
            );
          });
        }
        ctx.restore();
      }

      if (showBrandBlock) {
        drawFullFrameBrandLockup(ctx, product, brandCenterY, gemImg);
      }
    }

    // FULL-FRAME SLIDE 3
    if (slideNumber === 3) {
      let cursorBottom = contentBottomY;

      if (visibility.priceOrButton && product.showQrCode) {
        const qrRowH = 196;
        const qrRowY = cursorBottom - qrRowH;
        try {
          const qrTarget = getSafeHttpUrl(product.buyUrl) ?? 'https://shiriniiyas.ir';
          const qrDataUrl = await QRCode.toDataURL(qrTarget, {
            width: 200,
            margin: 1,
            color: { dark: '#171715', light: '#FFFFFF' },
          });
          const qrImg = await loadImage(qrDataUrl);

          ctx.save();
          ctx.fillStyle = 'rgba(16, 7, 11, 0.58)';
          drawRoundedRect(ctx, 86, qrRowY, STORY_WIDTH - 172, qrRowH, 28);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.28)';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = '#FFFFFF';
          drawRoundedRect(ctx, 112, qrRowY + 18, 160, 160, 18);
          ctx.fill();
          if (qrImg) {
            ctx.drawImage(qrImg, 122, qrRowY + 28, 140, 140);
          }

          ctx.direction = 'rtl';
          ctx.textAlign = 'right';
          ctx.textBaseline = 'top';
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 30px Vazirmatn, sans-serif';
          ctx.fillText('اسکن سریع برای سفارش', STORY_WIDTH - 122, qrRowY + 34);
          if (product.deliveryNote.trim()) {
            ctx.fillStyle = 'rgba(255,255,255,0.82)';
            ctx.font = '400 24px Vazirmatn, sans-serif';
            drawWrappedText(
              ctx,
              product.deliveryNote,
              STORY_WIDTH - 122,
              qrRowY + 84,
              STORY_WIDTH - 440,
              38,
              2
            );
          }
          ctx.restore();
        } catch {
          // Ignore QR errors
        }
        cursorBottom = qrRowY - 30;
      }

      if (visibility.priceOrButton) {
        const btnH = 142;
        const btnY = cursorBottom - btnH;
        const btnX = 86;
        const btnW = STORY_WIDTH - 172;
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 8;
        ctx.fillStyle = theme.accent;
        drawRoundedRect(ctx, btnX, btnY, btnW, btnH, 32);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.direction = 'rtl';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = theme.accentText;
        ctx.font = '800 44px Vazirmatn, sans-serif';
        ctx.fillText(
          product.linkStickerLabel || 'سفارش آنلاین',
          STORY_WIDTH / 2,
          btnY + btnH / 2
        );
        ctx.restore();
        cursorBottom = btnY - 40;
      }

      if (visibility.text) {
        ctx.save();
        ctx.direction = 'rtl';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.82)';
        ctx.shadowBlur = 20;
        ctx.shadowOffsetY = 5;
        if (product.ctaSubtext.trim()) {
          ctx.fillStyle = 'rgba(255,255,255,0.88)';
          ctx.font = '400 32px Vazirmatn, sans-serif';
          const subLines = wrapLines(ctx, product.ctaSubtext, STORY_WIDTH - 180, 2);
          subLines.forEach((line, idx) => {
            ctx.fillText(
              line,
              STORY_WIDTH / 2,
              cursorBottom - (subLines.length - 1 - idx) * 44
            );
          });
          cursorBottom -= subLines.length * 44 + 20;
        }
        if (product.ctaHeadline.trim()) {
          ctx.fillStyle = '#FFFFFF';
          ctx.font =
            product.visualStyle === 'bold'
              ? '400 84px Lalezar, Vazirmatn, sans-serif'
              : '800 60px Vazirmatn, sans-serif';
          const hLines = wrapLines(ctx, product.ctaHeadline, STORY_WIDTH - 170, 2);
          const lh = product.visualStyle === 'bold' ? 90 : 78;
          hLines.forEach((line, idx) => {
            ctx.fillText(
              line,
              STORY_WIDTH / 2,
              cursorBottom - (hLines.length - 1 - idx) * lh
            );
          });
        }
        ctx.restore();
      }

      if (showBrandBlock) {
        drawFullFrameBrandLockup(ctx, product, brandCenterY, gemImg);
      }
    }
  } else {
  drawBackgroundAndFrame(ctx, theme, visibility, frameStyle);

  if (showBrandBlock && product.brandPosition === 'top') {
    drawBrandSignature(ctx, product, theme, 128, gemImg);
  }

  // SLIDE 1
  if (slideNumber === 1) {
    const imgX = 96;
    const imgY = 128 + topBrandShift;
    const imgW = STORY_WIDTH - 192;
    const imgH = 1360 - topBrandShift - bottomBrandReserve;
    const box = fitPhotoBox(imgX, imgY, imgW, imgH, photoShape, imgRadius);

    if (visibility.photo) {
      if (productImg) {
        drawCoverImage(ctx, productImg, box.x, box.y, box.w, box.h, box.radius, t, box.isArch);
        strokePhotoBoxBorder(ctx, box, photoBorder, theme.border);
      } else {
        ctx.save();
        ctx.fillStyle = theme.surface;
        tracePhotoBoxPath(ctx, box);
        ctx.fill();
        ctx.restore();
      }
    }

    if (visibility.text && product.name.trim()) {
      ctx.save();
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = theme.textPrimary;
      ctx.font =
        product.visualStyle === 'bold'
          ? '400 86px Lalezar, Vazirmatn, sans-serif'
          : '800 66px Vazirmatn, sans-serif';
      drawWrappedText(
        ctx,
        product.name,
        STORY_WIDTH / 2,
        imgY + imgH + 74,
        STORY_WIDTH - 200,
        product.visualStyle === 'bold' ? 94 : 86,
        2
      );
      ctx.restore();
    }
  }

  // SLIDE 2
  if (slideNumber === 2) {
    const validSpecs = product.showSpecs
      ? product.specs.filter((s) => s.label.trim() || s.value.trim()).slice(0, 4)
      : [];

    const imgX = 96;
    const imgY = 128 + topBrandShift;
    const imgW = STORY_WIDTH - 192;
    const imgH =
      (validSpecs.length > 0 ? 570 : 750) - Math.round((topBrandShift + bottomBrandReserve) * 0.5);
    const box = fitPhotoBox(imgX, imgY, imgW, imgH, photoShape, imgRadius);

    if (visibility.photo && productImg) {
      drawCoverImage(ctx, productImg, box.x, box.y, box.w, box.h, box.radius, t, box.isArch);
      strokePhotoBoxBorder(ctx, box, photoBorder, theme.border);
    }

    const titleY = imgY + imgH + 64;
    let afterTitleY = titleY + 64;
    if (visibility.text) {
      ctx.save();
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = theme.textPrimary;
      ctx.font = '800 48px Vazirmatn, sans-serif';
      if (product.name.trim()) {
        afterTitleY = drawWrappedText(
          ctx,
          product.name,
          STORY_WIDTH / 2,
          titleY,
          STORY_WIDTH - 200,
          64,
          2
        );
      } else {
        afterTitleY = titleY;
      }

      if (product.unitLabel.trim()) {
        ctx.fillStyle = theme.textSecondary;
        ctx.font = '600 32px Vazirmatn, sans-serif';
        ctx.fillText(product.unitLabel, STORY_WIDTH / 2, afterTitleY + 14);
      }
      ctx.restore();
    }

    if (visibility.priceOrButton) {
      const priceBoxX = 96;
      const priceBoxW = STORY_WIDTH - 192;
      const priceBoxY = afterTitleY + (product.unitLabel.trim() ? 86 : 44);
      const hasPriceNote = Boolean(product.priceNote.trim());
      const discountPct = calculateDiscountPercent(product.price, product.originalPrice);
      const priceBoxH = hasPriceNote ? 430 : 385;

      ctx.save();
      ctx.fillStyle = theme.surfaceStrong;
      drawRoundedRect(ctx, priceBoxX, priceBoxY, priceBoxW, priceBoxH, 38);
      ctx.fill();
      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (discountPct) {
        ctx.fillStyle = theme.accent;
        ctx.font = '700 32px Vazirmatn, sans-serif';
        ctx.fillText(
          `قیمت با ${toPersianDigits(discountPct)}٪ تخفیف`,
          STORY_WIDTH / 2,
          priceBoxY + 66
        );
      }

      if (discountPct && product.originalPrice) {
        const oldText = `${formatToman(product.originalPrice)} تومان`;
        ctx.fillStyle = theme.textSecondary;
        ctx.font = '500 38px Vazirmatn, sans-serif';
        ctx.fillText(oldText, STORY_WIDTH / 2, priceBoxY + 124);
        const metrics = ctx.measureText(oldText);
        ctx.strokeStyle = theme.textSecondary;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(STORY_WIDTH / 2 - metrics.width / 2 - 12, priceBoxY + 124);
        ctx.lineTo(STORY_WIDTH / 2 + metrics.width / 2 + 12, priceBoxY + 124);
        ctx.stroke();
      }

      const formattedPrice = product.price.trim()
        ? formatToman(product.price)
        : '—';
      ctx.fillStyle = theme.textPrimary;
      ctx.font =
        product.visualStyle === 'bold'
          ? '400 132px Lalezar, Vazirmatn, sans-serif'
          : '900 118px Vazirmatn, sans-serif';
      ctx.fillText(
        formattedPrice,
        STORY_WIDTH / 2,
        discountPct ? priceBoxY + 230 : priceBoxY + 178
      );

      ctx.fillStyle = theme.accent;
      ctx.font = '700 40px Vazirmatn, sans-serif';
      ctx.fillText(
        'تومان',
        STORY_WIDTH / 2,
        discountPct ? priceBoxY + 316 : priceBoxY + 278
      );

      if (hasPriceNote) {
        ctx.fillStyle = theme.textSecondary;
        ctx.font = '400 26px Vazirmatn, sans-serif';
        ctx.fillText(product.priceNote, STORY_WIDTH / 2, priceBoxY + 382);
      }
      ctx.restore();

      if (validSpecs.length > 0) {
        const listTop = priceBoxY + priceBoxH + 46;
        const rowH = 84;
        ctx.save();
        ctx.direction = 'rtl';
        ctx.textBaseline = 'middle';

        validSpecs.forEach((spec, idx) => {
          const y = listTop + idx * rowH;
          ctx.strokeStyle = theme.border;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(96, y);
          ctx.lineTo(STORY_WIDTH - 96, y);
          ctx.stroke();

          ctx.textAlign = 'right';
          ctx.fillStyle = theme.textSecondary;
          ctx.font = '500 28px Vazirmatn, sans-serif';
          ctx.fillText(spec.label || 'ویژگی', STORY_WIDTH - 96, y + rowH / 2);

          ctx.textAlign = 'left';
          ctx.fillStyle = theme.textPrimary;
          ctx.font = '700 30px Vazirmatn, sans-serif';
          ctx.fillText(spec.value || '—', 96, y + rowH / 2);
        });
        ctx.restore();
      }
    }
  }

  // SLIDE 3
  if (slideNumber === 3) {
    const imgX = 96;
    const imgY = 128 + topBrandShift;
    const imgW = STORY_WIDTH - 192;
    const imgH =
      (product.showQrCode ? 640 : 810) - Math.round((topBrandShift + bottomBrandReserve) * 0.5);
    const box = fitPhotoBox(imgX, imgY, imgW, imgH, photoShape, imgRadius);

    if (visibility.photo && productImg) {
      drawCoverImage(ctx, productImg, box.x, box.y, box.w, box.h, box.radius, t, box.isArch);
      strokePhotoBoxBorder(ctx, box, photoBorder, theme.border);
    }

    const ctaY = imgY + imgH + 76;
    let afterCtaTitle = ctaY + 80;
    if (visibility.text) {
      ctx.save();
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = theme.textPrimary;
      ctx.font =
        product.visualStyle === 'bold'
          ? '400 80px Lalezar, Vazirmatn, sans-serif'
          : '800 58px Vazirmatn, sans-serif';
      if (product.ctaHeadline.trim()) {
        afterCtaTitle = drawWrappedText(
          ctx,
          product.ctaHeadline,
          STORY_WIDTH / 2,
          ctaY,
          STORY_WIDTH - 200,
          product.visualStyle === 'bold' ? 88 : 80,
          2
        );
      } else {
        afterCtaTitle = ctaY;
      }

      if (product.ctaSubtext.trim()) {
        ctx.fillStyle = theme.textSecondary;
        ctx.font = '400 32px Vazirmatn, sans-serif';
        drawWrappedText(
          ctx,
          product.ctaSubtext,
          STORY_WIDTH / 2,
          afterCtaTitle + 24,
          STORY_WIDTH - 210,
          48,
          2
        );
      }
      ctx.restore();
    }

    if (visibility.priceOrButton) {
      const btnY = product.showQrCode ? afterCtaTitle + 164 : afterCtaTitle + 186;
      const btnX = 116;
      const btnW = STORY_WIDTH - 232;
      const btnH = 152;

      ctx.save();
      ctx.fillStyle = theme.accent;
      drawRoundedRect(ctx, btnX, btnY, btnW, btnH, 34);
      ctx.fill();

      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = theme.accentText;
      ctx.font = '800 46px Vazirmatn, sans-serif';
      ctx.fillText(
        product.linkStickerLabel || 'سفارش آنلاین',
        STORY_WIDTH / 2,
        btnY + btnH / 2
      );
      ctx.restore();

      if (product.showQrCode) {
        const qrRowY = btnY + btnH + 54;
        try {
          const qrTarget = getSafeHttpUrl(product.buyUrl) ?? 'https://shiriniiyas.ir';
          const qrDataUrl = await QRCode.toDataURL(qrTarget, {
            width: 220,
            margin: 1,
            color: {
              dark: '#171715',
              light: '#FFFFFF',
            },
          });
          const qrImg = await loadImage(qrDataUrl);

          ctx.save();
          ctx.fillStyle = theme.surface;
          drawRoundedRect(ctx, 96, qrRowY, STORY_WIDTH - 192, 224, 32);
          ctx.fill();
          ctx.strokeStyle = theme.border;
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = '#FFFFFF';
          drawRoundedRect(ctx, 124, qrRowY + 22, 180, 180, 18);
          ctx.fill();

          if (qrImg) {
            ctx.drawImage(qrImg, 134, qrRowY + 32, 160, 160);
          }

          ctx.direction = 'rtl';
          ctx.textAlign = 'right';
          ctx.textBaseline = 'top';
          ctx.fillStyle = theme.textPrimary;
          ctx.font = '700 32px Vazirmatn, sans-serif';
          ctx.fillText('اسکن سریع برای سفارش', STORY_WIDTH - 132, qrRowY + 42);

          if (product.deliveryNote.trim()) {
            ctx.fillStyle = theme.textSecondary;
            ctx.font = '400 25px Vazirmatn, sans-serif';
            drawWrappedText(
              ctx,
              product.deliveryNote,
              STORY_WIDTH - 132,
              qrRowY + 96,
              STORY_WIDTH - 480,
              40,
              2
            );
          }
          ctx.restore();
        } catch {
          // Ignore QR generation issues
        }
      }
    }
  }

  if (showBrandBlock && product.brandPosition === 'bottom') {
    drawBrandSignature(ctx, product, theme, STORY_HEIGHT - 122, gemImg);
  }
  } // end standard framed vs full-frame branch

  // Draw Decorative Graphical Stickers Layer (Yas Brand Logos, Persian/English Crests & Pastry/Bread Vectors)
  if (activeStickers.length > 0) {
    for (const sticker of activeStickers) {
      const assetUrl = getStickerAssetUrl(sticker.kind, product.brandLogoUrl);
      let stickerImg: HTMLImageElement | null = null;
      if (assetUrl) {
        stickerImg = await loadImage(assetUrl);
      } else {
        const svgMarkup = getStickerStandaloneSvg(
          sticker.kind,
          `exp-${sticker.id}`,
          undefined,
          product.brandLogoVectorSvg
        );
        const svgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
        stickerImg = await loadImage(svgUrl);
      }
      if (!stickerImg) continue;

      const baseSize = STORY_WIDTH * 0.22;
      const cx = (sticker.x / 100) * STORY_WIDTH;
      const cy = (sticker.y / 100) * STORY_HEIGHT;

      ctx.save();
      ctx.globalAlpha = Math.max(0.15, Math.min(1, sticker.opacity / 100));
      ctx.translate(cx, cy);
      ctx.rotate((sticker.rotation * Math.PI) / 180);
      ctx.scale(sticker.scale, sticker.scale);

      ctx.shadowColor = 'rgba(23, 23, 21, 0.22)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 8;

      if (assetUrl) {
        ctx.beginPath();
        ctx.arc(0, 0, baseSize / 2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.save();
        ctx.clip();
        ctx.drawImage(stickerImg, -baseSize / 2, -baseSize / 2, baseSize, baseSize);
        ctx.restore();
        ctx.strokeStyle = '#C9963B';
        ctx.lineWidth = 4;
        ctx.stroke();
      } else {
        ctx.drawImage(stickerImg, -baseSize / 2, -baseSize / 2, baseSize, baseSize);
      }
      ctx.restore();
    }
  }

  return canvas;
}

export async function downloadSlidePng(
  slideNumber: 1 | 2 | 3,
  product: StoryProduct,
  palette: ComputedStoryPalette,
  visibility?: LayerVisibilityConfig
): Promise<void> {
  const theme = getSlideTheme(palette, slideNumber);
  const canvas = await renderSlideToCanvas(slideNumber, product, theme, visibility);
  const dataUrl = canvas.toDataURL('image/png');
  const safeName = (product.name || 'story')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 28);
  const slideNames: Record<1 | 2 | 3, string> = {
    1: 'slide-1-intro',
    2: 'slide-2-price',
    3: 'slide-3-link',
  };

  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `${safeName}-${slideNames[slideNumber]}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function downloadAllSlidesPng(
  product: StoryProduct,
  palette: ComputedStoryPalette
): Promise<void> {
  const slides: Array<1 | 2 | 3> = [1, 2, 3];
  for (const slideNum of slides) {
    await downloadSlidePng(slideNum, product, palette);
    await new Promise((r) => setTimeout(r, 260));
  }
}
