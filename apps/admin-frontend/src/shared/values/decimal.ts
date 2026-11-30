export function parseDecimal(raw: string, max: number): number | null {
  const text = raw.trim();
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(text)) return null;

  const value = Number(text.replace(',', '.'));
  return value <= max ? value : null;
}
