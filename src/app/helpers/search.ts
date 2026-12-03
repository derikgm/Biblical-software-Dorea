/** Normaliza un texto para buscarlo: minúsculas y sin diacríticos. */
export function normalize_search_text(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/** Indica si `text` contiene `query` ignorando mayúsculas y acentos. */
export function matches_search(text: string, query: string): boolean {
  const normalized_query = normalize_search_text(query.trim());

  if (!normalized_query) return true;

  return normalize_search_text(text).includes(normalized_query);
}

/** Carpeta contenedora de una ruta (`a/b/c.txt` → `a/b`). */
export function folder_of(path: string): string {
  const index = path.lastIndexOf('/');

  return index === -1 ? '' : path.slice(0, index);
}

/** Último segmento de una carpeta, para mostrarlo en la interfaz. */
export function folder_label(folder: string): string {
  if (!folder) return '';

  const parts = folder.split('/');

  return parts[parts.length - 1] ?? '';
}
