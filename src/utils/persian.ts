const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

export function toEnglishDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

export function cleanNumericInput(input: string): string {
  return toEnglishDigits(input).replace(/[^\d]/g, '');
}

export function formatToman(digitsStr: string): string {
  const cleaned = cleanNumericInput(digitsStr);
  if (!cleaned) return '۰';
  const num = Number(cleaned);
  if (Number.isNaN(num)) return toPersianDigits(cleaned);
  const formatted = num.toLocaleString('en-US');
  return toPersianDigits(formatted);
}

export function formatPersianNumberInput(digitsStr: string): string {
  const cleaned = cleanNumericInput(digitsStr);
  if (!cleaned) return '';
  const num = Number(cleaned);
  if (Number.isNaN(num)) return toPersianDigits(cleaned);
  return toPersianDigits(num.toLocaleString('en-US'));
}

export function calculateDiscountPercent(
  priceStr: string,
  originalPriceStr: string
): number | null {
  const price = Number(cleanNumericInput(priceStr));
  const original = Number(cleanNumericInput(originalPriceStr));
  if (!price || !original || original <= price) return null;
  const pct = Math.round(((original - price) / original) * 100);
  return pct > 0 && pct < 95 ? pct : null;
}

export function formatDisplayUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return 'cafebakery.ir/order';
  return trimmed
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .replace(/\/$/, '');
}

export function getSafeHttpUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const parsed = new URL(withProtocol);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
