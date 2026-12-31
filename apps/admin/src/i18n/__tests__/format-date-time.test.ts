import { describe, expect, test } from "bun:test";

import {
  formatDateTime,
  formatLocalDateTime,
  formatShortDateTime,
  formatYear,
} from "@/i18n/format-date-time";
import { LOCALES } from "@/i18n/locales";

describe("formatDateTime", () => {
  test("言語ごとの書式で、日付と時刻を出す", () => {
    const iso = "2026-03-04T05:06:00.000Z";

    const expected = (locale: string): string =>
      new Intl.DateTimeFormat(locale, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(iso));

    expect(formatDateTime("ja", iso)).toBe(expected("ja"));
    expect(formatDateTime("en", iso)).toBe(expected("en"));
    expect(formatDateTime("ja", iso)).not.toBe(formatDateTime("en", iso));
  });
});

describe("formatShortDateTime", () => {
  const now = new Date(2026, 0, 1, 14, 30);

  const format = (date: Date): string[] =>
    (["ja", "en", "zh-Hans"] as const).map((locale) =>
      formatShortDateTime(locale, { iso: date.toISOString(), now }),
    );

  test("今日の日時は、時刻だけにする", () => {
    expect(format(new Date(2026, 0, 1, 0, 5))).toEqual([
      "0:05",
      "12:05 AM",
      "0:05",
    ]);
  });

  test("同じ年の日時は、月と日にする", () => {
    expect(format(new Date(2026, 2, 4))).toEqual(["3月4日", "Mar 4", "3月4日"]);
  });

  test("前の日でも、年が違えば年を付ける", () => {
    expect(format(new Date(2025, 11, 31, 23, 59))).toEqual([
      "2025年12月31日",
      "Dec 31, 2025",
      "2025年12月31日",
    ]);
  });
});

describe("formatLocalDateTime", () => {
  test("時差を含まない日時を、タイムゾーンで変換せずに出す", () => {
    const local = "2025-05-01T23:42:07";

    for (const locale of LOCALES) {
      const expected = new Intl.DateTimeFormat(locale, {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "UTC",
      }).format(Date.UTC(2025, 4, 1, 23, 42, 7));

      expect(formatLocalDateTime(locale, local)).toBe(expected);
    }
  });

  test("UTC より西で見ても、撮影地の日付を保ち、秒の小数を読める", () => {
    const result = Bun.spawnSync({
      cmd: [
        process.execPath,
        "--eval",
        'import { formatLocalDate } from "../format-date-time.ts"; console.log(formatLocalDate("ja", "2025-05-01T00:00:00.25"));',
      ],
      cwd: import.meta.dir,
      env: { TZ: "America/Los_Angeles" },
    });

    expect(result.exitCode).toBe(0);
    expect(result.stdout.toString().trim()).toBe("2025/05/01");
  });
});

describe("formatMonthDayTime", () => {
  test("下書きの編集日時は、月と日と時刻で出す", () => {
    const iso = "2026-12-21T12:05:00.000Z";

    const expected = (locale: string): string =>
      new Intl.DateTimeFormat(locale, {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZone: "Asia/Tokyo",
      }).format(new Date(iso));

    const result = Bun.spawnSync({
      cmd: [
        process.execPath,
        "--eval",
        'import { formatMonthDayTime } from "../format-date-time.ts"; for (const locale of ["ja", "en"]) console.log(formatMonthDayTime(locale, "2026-12-21T12:05:00.000Z"));',
      ],
      cwd: import.meta.dir,
      env: { TZ: "Asia/Tokyo" },
    });

    expect(result.exitCode).toBe(0);
    expect(result.stdout.toString().trim().split("\n")).toEqual([
      expected("ja"),
      expected("en"),
    ]);
  });
});

describe("formatMonthDay / formatMonth / formatDayNumber / formatYear", () => {
  test("記事の行の日付を、月と日・月だけ・日の数字に分けて出せる", () => {
    const result = Bun.spawnSync({
      cmd: [
        process.execPath,
        "--eval",
        'import { formatDayNumber, formatMonth, formatMonthDay } from "../format-date-time.ts"; const iso = "2026-12-21T12:00:00.000Z"; console.log(JSON.stringify([formatMonthDay("ja", iso), formatMonthDay("en", iso), formatMonth("ja", iso), formatMonth("en", iso), formatMonth("zh-Hans", iso), formatDayNumber("ja", iso), formatDayNumber("en", iso), formatDayNumber("zh-Hans", iso)]));',
      ],
      cwd: import.meta.dir,
      env: { TZ: "Asia/Tokyo" },
    });

    expect(result.exitCode).toBe(0);
    expect(JSON.parse(result.stdout.toString().trim())).toEqual([
      "12月21日",
      "Dec 21",
      "12月",
      "Dec",
      "12月",
      "21",
      "21",
      "21",
    ]);
  });

  test("年の見出しは、100年より前の年も含めて表示言語の書式で出す", () => {
    expect(formatYear("ja", 2026)).toBe("2026年");
    expect(formatYear("en", 2026)).toBe("2026");
    expect(formatYear("zh-Hans", 2026)).toBe("2026年");
    expect(formatYear("ja", 26)).toBe("26年");
    expect(formatYear("en", 1)).toBe("1");
  });
});
