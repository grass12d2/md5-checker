import { describe, expect, it } from "vitest";
import SparkMD5 from "spark-md5";
import {
  calculateMd5,
  formatSize,
  isFileTooLarge,
  isValidMd5,
  MAX_FILE_SIZE,
  normalizeHash,
} from "./md5";

const EMPTY_MD5 = "d41d8cd98f00b204e9800998ecf8427e";
const ABC_MD5 = "900150983cd24fb0d6963f7d28e17f72";

describe("normalizeHash", () => {
  it("удаляет пробелы по краям и внутри, переводит в нижний регистр", () => {
    expect(normalizeHash("  D41D8CD98F00B204E9800998ECF8427E  ")).toBe(EMPTY_MD5);
    expect(normalizeHash("d41d8cd9 8f00b204\te9800998 ecf8427e")).toBe(EMPTY_MD5);
  });
});

describe("isValidMd5", () => {
  it("принимает 32 шестнадцатеричных символа", () => {
    expect(isValidMd5(EMPTY_MD5)).toBe(true);
  });

  it("отклоняет некорректный ввод (раздел 8.4)", () => {
    expect(isValidMd5("")).toBe(false);
    expect(isValidMd5("d41d8cd98f00b204")).toBe(false);
    expect(isValidMd5(EMPTY_MD5 + "00")).toBe(false);
    expect(isValidMd5("z41d8cd98f00b204e9800998ecf8427e")).toBe(false);
  });

  it("принимает корректную сумму с пробелами после нормализации", () => {
    expect(isValidMd5(normalizeHash(`   ${ABC_MD5}   `))).toBe(true);
  });
});

describe("SparkMD5.ArrayBuffer.hash", () => {
  it("даёт эталонное значение для пустого файла", () => {
    expect(SparkMD5.ArrayBuffer.hash(new ArrayBuffer(0))).toBe(EMPTY_MD5);
  });

  it("даёт эталонное значение для байтов 'abc'", () => {
    const bytes = new TextEncoder().encode("abc");
    expect(SparkMD5.ArrayBuffer.hash(bytes.buffer)).toBe(ABC_MD5);
  });

  it("изменяется при добавлении одного байта", () => {
    const bytes = new TextEncoder().encode("abcd");
    expect(SparkMD5.ArrayBuffer.hash(bytes.buffer)).not.toBe(ABC_MD5);
  });
});

describe("isFileTooLarge", () => {
  it("допускает файлы до 100 Мбайт и отклоняет большие", () => {
    expect(MAX_FILE_SIZE).toBe(104857600);
    expect(isFileTooLarge(0)).toBe(false);
    expect(isFileTooLarge(MAX_FILE_SIZE)).toBe(false);
    expect(isFileTooLarge(MAX_FILE_SIZE + 1)).toBe(true);
  });
});

describe("calculateMd5 (поблочное чтение)", () => {
  it("даёт эталонные значения для пустого файла и 'abc'", async () => {
    expect(await calculateMd5(new Blob([]))).toBe(EMPTY_MD5);
    expect(await calculateMd5(new Blob(["abc"]))).toBe(ABC_MD5);
  });

  it("совпадает с вычислением за один проход", async () => {
    const data = new Uint8Array(10_000).map((_, index) => index % 251);
    const whole = SparkMD5.ArrayBuffer.hash(data.buffer);

    for (const chunkSize of [1, 7, 64, 1000, 4096, 20_000]) {
      expect(await calculateMd5(new Blob([data]), undefined, chunkSize)).toBe(whole);
    }
  });

  it("сообщает о прогрессе до 100 %", async () => {
    const progress: number[] = [];
    await calculateMd5(new Blob([new Uint8Array(1000)]), (p) => progress.push(p), 300);
    expect(progress).toEqual([0.3, 0.6, 0.9, 1]);
  });
});

describe("formatSize", () => {
  it("согласует слово «байт» с числом", () => {
    expect(formatSize(0)).toBe("0 байт");
    expect(formatSize(1)).toBe("1 байт");
    expect(formatSize(3)).toBe("3 байта");
    expect(formatSize(5)).toBe("5 байт");
    expect(formatSize(11)).toBe("11 байт");
    expect(formatSize(12)).toBe("12 байт");
    expect(formatSize(21)).toBe("21 байт");
    expect(formatSize(22)).toBe("22 байта");
    expect(formatSize(104)).toBe("104 байта");
    expect(formatSize(111)).toBe("111 байт");
  });

  it("разделяет разряды больших чисел", () => {
    expect(formatSize(94371840).replace(/\s/g, " ")).toBe("94 371 840 байт");
  });
});
