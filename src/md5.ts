import SparkMD5 from "spark-md5";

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

/** Размер блока при поблочном чтении файла — 2 Мбайт (дополнительное задание 11.3). */
export const CHUNK_SIZE = 2 * 1024 * 1024;

/**
 * Вычисляет MD5 файла по частям: файл читается блоками через Blob.slice,
 * каждый блок добавляется методом append, итог возвращает метод end.
 * В памяти одновременно находится только один блок.
 */
export async function calculateMd5(
  file: Blob,
  onProgress?: (progress: number) => void,
  chunkSize: number = CHUNK_SIZE
): Promise<string> {
  const spark = new SparkMD5.ArrayBuffer();

  for (let offset = 0; offset < file.size; offset += chunkSize) {
    const chunk = await file.slice(offset, offset + chunkSize).arrayBuffer();
    spark.append(chunk);
    onProgress?.(Math.min(offset + chunkSize, file.size) / file.size);
  }

  return spark.end();
}
