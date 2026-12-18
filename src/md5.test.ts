import { describe, expect, it } from "vitest";
import SparkMD5 from "spark-md5";
import {
  calculateMd5,
  isFileTooLarge,
  isValidMd5,
  MAX_FILE_SIZE,
  normalizeHash,
} from "./md5";

const EMPTY_MD5 = "d41d8cd98f00b204e9800998ecf8427e";
const ABC_MD5 = "900150983cd24fb0d6963f7d28e17f72";

describe("normalizeHash", () => {
  it("trims, lowercases and removes inner spaces", () => {
    expect(normalizeHash("  D41D8CD98F00B204E9800998ECF8427E  ")).toBe(EMPTY_MD5);
    expect(normalizeHash("d41d8cd9 8f00b204\te9800998 ecf8427e")).toBe(EMPTY_MD5);
  });
});

describe("isValidMd5", () => {
  it("accepts 32 hexadecimal characters", () => {
    expect(isValidMd5(EMPTY_MD5)).toBe(true);
  });

  it("rejects incorrect input (section 8.4)", () => {
    expect(isValidMd5("")).toBe(false);
    expect(isValidMd5("d41d8cd98f00b204")).toBe(false);
    expect(isValidMd5(EMPTY_MD5 + "00")).toBe(false);
    expect(isValidMd5("z41d8cd98f00b204e9800998ecf8427e")).toBe(false);
  });

  it("accepts a correct hash with spaces after normalization", () => {
    expect(isValidMd5(normalizeHash(`   ${ABC_MD5}   `))).toBe(true);
  });
});

describe("SparkMD5.ArrayBuffer.hash", () => {
  it("returns the known value for an empty file", () => {
    expect(SparkMD5.ArrayBuffer.hash(new ArrayBuffer(0))).toBe(EMPTY_MD5);
  });

  it("returns the known value for the bytes 'abc'", () => {
    const bytes = new TextEncoder().encode("abc");
    expect(SparkMD5.ArrayBuffer.hash(bytes.buffer)).toBe(ABC_MD5);
  });

  it("changes when one byte is added", () => {
    const bytes = new TextEncoder().encode("abcd");
    expect(SparkMD5.ArrayBuffer.hash(bytes.buffer)).not.toBe(ABC_MD5);
  });
});

describe("isFileTooLarge", () => {
  it("allows files up to 100 MB and rejects larger ones", () => {
    expect(MAX_FILE_SIZE).toBe(104857600);
    expect(isFileTooLarge(0)).toBe(false);
    expect(isFileTooLarge(MAX_FILE_SIZE)).toBe(false);
    expect(isFileTooLarge(MAX_FILE_SIZE + 1)).toBe(true);
  });
});

describe("calculateMd5 (chunked reading)", () => {
  it("returns the known values for an empty file and 'abc'", async () => {
    expect(await calculateMd5(new Blob([]))).toBe(EMPTY_MD5);
    expect(await calculateMd5(new Blob(["abc"]))).toBe(ABC_MD5);
  });

  it("gives the same result as hashing the whole buffer at once", async () => {
    const data = new Uint8Array(10_000).map((_, index) => index % 251);
    const whole = SparkMD5.ArrayBuffer.hash(data.buffer);

    for (const chunkSize of [1, 7, 64, 1000, 4096, 20_000]) {
      expect(await calculateMd5(new Blob([data]), undefined, chunkSize)).toBe(whole);
    }
  });

  it("reports progress up to 100%", async () => {
    const progress: number[] = [];
    await calculateMd5(new Blob([new Uint8Array(1000)]), (p) => progress.push(p), 300);
    expect(progress).toEqual([0.3, 0.6, 0.9, 1]);
  });
});
