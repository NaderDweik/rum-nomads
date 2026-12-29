// Star postcard: the message, its word wrap and the layout of the card. Pure, no DOM.
export const MAX_MESSAGE = 140;
export const CARD_W = 1200;
export const CARD_H = 800;

/** Keeps letters, digits and punctuation, trims, and stops at 140 characters. Line breaks become spaces. */
export function cleanMessage(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const text = raw
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return Array.from(text).slice(0, MAX_MESSAGE).join('').trim();
}

/**
 * Breaks text into lines no wider than maxWidth, using the measure function the canvas provides.
 * A word longer than a line is cut. At most maxLines lines; the last one ends with an ellipsis when text is left over.
 */
export function wrap(text: string, maxWidth: number, measure: (s: string) => number, maxLines: number): string[] {
  const words = text.split(' ').filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (measure(next) <= maxWidth) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    line = w;
    while (measure(line) > maxWidth && line.length > 1) {
      let cut = line.length - 1;
      while (cut > 1 && measure(line.slice(0, cut)) > maxWidth) cut--;
      lines.push(line.slice(0, cut));
      line = line.slice(cut);
    }
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  const last = kept[maxLines - 1];
  let shown = last;
  while (shown.length > 1 && measure(`${shown}…`) > maxWidth) shown = shown.slice(0, -1);
  kept[maxLines - 1] = `${shown.trimEnd()}…`;
  return kept;
}

/** Arabic cards put the text on the right and the sky on the left, in the same way as the page. The chart itself is never mirrored. */
export function layoutFor(lang: 'en' | 'ar') {
  const sky = lang === 'ar' ? { cx: 330, cy: 420, r: 250 } : { cx: 870, cy: 400, r: 250 };
  const textX = lang === 'ar' ? CARD_W - 90 : 90;
  return { sky, textX, rtl: lang === 'ar' };
}
