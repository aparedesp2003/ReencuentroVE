// Strips diacritics, normalizes cedula format, and lowercases names for consistent fuzzy matching.

export function normalizeForSearch(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // strip accent marks
    .toLowerCase()
    .trim()
}

export function normalizeCedula(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/^[VEJPGvejpg]-?/, '') // strip V-, E- prefix
    .replace(/[\s.\-]/g, '')         // remove dots, dashes, spaces
}

export function normalizeName(name: string): string {
  return normalizeForSearch(name)
    .replace(/\s+/g, ' ')
}
