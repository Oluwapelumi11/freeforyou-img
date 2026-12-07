/** Exhibit A to Z, then AA, AB. Or numbers, or a fixed-width page number. */
export function exhibitLabel(style: string, word: string, n: number): string {
  const w = word.trim();
  if (style === 'bates') return `${w}${String(n).padStart(4, '0')}`;
  let text = String(n);
  if (style === 'letter') for (text = ''; n > 0; n = Math.floor((n - 1) / 26)) text = String.fromCharCode(65 + ((n - 1) % 26)) + text;
  return `${w} ${text}`.trim();
}
