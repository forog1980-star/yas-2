import React, { useLayoutEffect, useRef, useState } from 'react';
import {
  ComputedSlideTheme,
  LayerVisibilityConfig,
  StoryProduct,
} from '../types/story';
import { StorySlideCard } from './StorySlideCard';

const CANONICAL_WIDTH = 320;
const CANONICAL_HEIGHT = 569; // Exact 9:16 ratio (320 * 16 / 9 = 568.89)

interface ResponsiveSlideFrameProps {
  slideNumber: 1 | 2 | 3;
  product: StoryProduct;
  theme: ComputedSlideTheme;
  compact?: boolean;
  visibility?: LayerVisibilityConfig;
  className?: string;
}

/**
 * Renders StorySlideCard inside a canonical 320x569 (9:16) artboard and scales it
 * smoothly to fit its container width. This guarantees full-frame visual fidelity
 * across every screen height, window resize, and browser zoom level with zero clipping.
 */
export const ResponsiveSlideFrame: React.FC<ResponsiveSlideFrameProps> = ({
  slideNumber,
  product,
  theme,
  compact = false,
  visibility,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = (width: number) => {
      if (width > 0) {
        setScale(width / CANONICAL_WIDTH);
      }
    };

    updateScale(el.getBoundingClientRect().width);

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        updateScale(entry.contentRect.width);
      }
    });
    observer.observe(el);

    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      dir="ltr"
      className={`relative aspect-[9/16] w-full overflow-hidden ${className}`}
    >
      <div
        className="absolute top-0 left-0 origin-top-left"
        style={{
          width: `${CANONICAL_WIDTH}px`,
          height: `${CANONICAL_HEIGHT}px`,
          transform: `scale(${scale})`,
          willChange: 'transform',
        }}
      >
        <StorySlideCard
          slideNumber={slideNumber}
          product={product}
          theme={theme}
          compact={compact}
          visibility={visibility}
        />
      </div>
    </div>
  );
};
