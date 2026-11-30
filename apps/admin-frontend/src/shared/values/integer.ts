export function parseInteger(raw: string, min: number, max: number): number | null {
  const text = raw.trim();
  if (!/^\d+$/.test(text)) return null;

  const value = Number(text);
  return value >= min && value <= max ? value : null;
}
