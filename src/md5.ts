/** Приводит контрольную сумму к единому виду: без пробелов, в нижнем регистре. */
export function normalizeHash(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, "");
}

/** Проверяет, что строка — это 32 шестнадцатеричных символа (запись MD5). */
export function isValidMd5(value: string): boolean {
  return /^[0-9a-f]{32}$/.test(value);
}
