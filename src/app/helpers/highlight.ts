export interface HighlightSegment {
  text: string;
  highlighted: boolean;
}

/** Escapa metacaracteres de RegExp para usarlos como literal en un patrón. */
export function escape_reg_exp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Divide un texto en segmentos normales y resaltados según las palabras
 * buscadas. El resultado se renderiza con `@for`, sin `innerHTML`.
 */
export function build_highlight_segments(text: string, words: string[]): HighlightSegment[] {
  const clean_words = words.filter((word) => word.length > 0);

  if (!text || clean_words.length === 0) {
    return [{ text, highlighted: false }];
  }

  const pattern = new RegExp(`\\b(${clean_words.map(escape_reg_exp).join('|')})\\b`, 'gi');
  const segments: HighlightSegment[] = [];
  let last_index = 0;

  for (const match of text.matchAll(pattern)) {
    const index = match.index ?? 0;

    if (index > last_index) {
      segments.push({ text: text.slice(last_index, index), highlighted: false });
    }

    segments.push({ text: match[0], highlighted: true });
    last_index = index + match[0].length;
  }

  if (last_index < text.length) {
    segments.push({ text: text.slice(last_index), highlighted: false });
  }

  return segments;
}
