/** Приводит контрольную сумму к единому виду: без пробелов, в нижнем регистре. */
export function normalizeHash(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, "");
}

/** Проверяет, что строка — это 32 шестнадцатеричных символа (запись MD5). */
export function isValidMd5(value: string): boolean {
  return /^[0-9a-f]{32}$/.test(value);
}

/** Максимальный размер проверяемого файла — 100 Мбайт (дополнительное задание 11.1). */
export const MAX_FILE_SIZE = 100 * 1024 * 1024;

export function isFileTooLarge(size: number): boolean {
  return size > MAX_FILE_SIZE;
}
