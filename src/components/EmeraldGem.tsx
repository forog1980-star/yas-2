import React from 'react';

interface BrandEmblemProps {
  className?: string;
  size?: number;
}

export function getBrandEmblemAssetUrl(): string | null {
  return null;
}

/**
 * Clean jasmine flower brand emblem for شیرینی یاس (will be replaced by official logo once provided).
 */
export const EmeraldGem: React.FC<BrandEmblemProps> = ({
  className = '',
  size = 20,
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`inline-block shrink-0 select-none ${className}`}
      style={{ width: size, height: size }}
    >
      <circle cx="32" cy="32" r="30" fill="#FFFDF8" fillOpacity="0.92" stroke="#D4AF37" strokeWidth="2.5" />
      <g fill="#B8794B" stroke="#7E4D29" strokeWidth="1.2">
        <ellipse cx="32" cy="17" rx="5.5" ry="10" />
        <ellipse cx="32" cy="17" rx="5.5" ry="10" transform="rotate(72 32 32)" />
        <ellipse cx="32" cy="17" rx="5.5" ry="10" transform="rotate(144 32 32)" />
        <ellipse cx="32" cy="17" rx="5.5" ry="10" transform="rotate(216 32 32)" />
        <ellipse cx="32" cy="17" rx="5.5" ry="10" transform="rotate(288 32 32)" />
      </g>
      <circle cx="32" cy="32" r="5.2" fill="#F5D78E" stroke="#8F6321" strokeWidth="1.4" />
    </svg>
  );
};
