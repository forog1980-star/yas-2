import React from 'react';

interface BrandEmblemProps {
  className?: string;
  size?: number;
  logoUrl?: string;
}

export function getDefaultYasLogoUrl(): string {
  const base = import.meta.env.BASE_URL || '/';
  return `${base}assets/aistudio/Luxurious_Yas_Patisserie_Emblem_62db37d6.png`;
}

export function getBrandEmblemAssetUrl(customLogoUrl?: string): string {
  const trimmed = customLogoUrl?.trim();
  if (trimmed) return trimmed;
  return getDefaultYasLogoUrl();
}

/**
 * Official circular brand emblem for شیرینی یاس (supports custom user-uploaded logo override).
 */
export const EmeraldGem: React.FC<BrandEmblemProps> = ({
  className = '',
  size = 20,
  logoUrl,
}) => {
  const src = getBrandEmblemAssetUrl(logoUrl);
  return (
    <img
      src={src}
      alt="نشان شیرینی یاس"
      draggable={false}
      width={size}
      height={size}
      className={`inline-block shrink-0 rounded-full object-cover select-none ${className}`}
      style={{ width: size, height: size }}
    />
  );
};
