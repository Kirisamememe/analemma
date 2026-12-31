import type { Locale } from "@/i18n/locales";

/** ISO 8601 の日時を、表示言語の書式で、日付と時刻にする。 */
export const formatDateTime = (locale: Locale, iso: string): string =>
  new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));

const formatLocal = (
  locale: Locale,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat =>
  new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" });

/** 時差を含まない ISO 8601 の日時(撮影した現地の日時)を、表示言語の書式で、日付と時刻にする。 */
export const formatLocalDateTime = (locale: Locale, local: string): string =>
  formatLocal(locale, { dateStyle: "medium", timeStyle: "short" }).format(
    new Date(`${local}Z`),
  );

const localDates = new Map<Locale, Intl.DateTimeFormat>();

/** 時差を含まない ISO 8601 の日時(撮影した現地の日時)を、表示言語の書式で、日付にする。 */
export const formatLocalDate = (locale: Locale, local: string): string => {
  let formatter = localDates.get(locale);

  if (formatter === undefined) {
    formatter = formatLocal(locale, { dateStyle: "medium" });
    localDates.set(locale, formatter);
  }

  return formatter.format(new Date(`${local}Z`));
};

const formatters = new Map<string, Intl.DateTimeFormat>();

const formatterOf = (
  locale: Locale,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat => {
  const key = `${locale} ${JSON.stringify(options)}`;
  let formatter = formatters.get(key);

  if (formatter === undefined) {
    formatter = new Intl.DateTimeFormat(locale, options);
    formatters.set(key, formatter);
  }

  return formatter;
};

/** ISO 8601 の日時を、表示言語の書式で、月の名前を使った日付と時刻にする(「2025年8月12日 21:30」)。 */
export const formatLongDateTime = (locale: Locale, iso: string): string =>
  formatterOf(locale, { dateStyle: "long", timeStyle: "short" }).format(
    new Date(iso),
  );

/** ISO 8601 の日時を、表示言語の書式で、月と日にする。 */
export const formatMonthDay = (locale: Locale, iso: string): string =>
  formatterOf(locale, { month: "short", day: "numeric" }).format(new Date(iso));

/** ISO 8601 の日時を、表示言語の書式で、月と日と時刻にする。 */
export const formatMonthDayTime = (locale: Locale, iso: string): string =>
  formatterOf(locale, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));

/** 今と比べて短くする日時。 */
type ShortDateTime = {
  /** 短くする日時(ISO 8601)。 */
  readonly iso: string;
  /** 比べる今の日時。 */
  readonly now: Date;
};

/** ISO 8601 の日時を、表示言語の書式で短くする(今日なら時刻、今年なら月と日、ほかの年なら年と月と日)。 */
export const formatShortDateTime = (
  locale: Locale,
  { iso, now }: ShortDateTime,
): string => {
  const date = new Date(iso);

  if (date.toDateString() === now.toDateString()) {
    return formatterOf(locale, { hour: "numeric", minute: "2-digit" }).format(
      date,
    );
  }

  if (date.getFullYear() === now.getFullYear()) {
    return formatMonthDay(locale, iso);
  }

  return formatterOf(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
};

/** 年を、表示言語の書式にする(「2026年」「2026」)。 */
export const formatYear = (locale: Locale, year: number): string => {
  const date = new Date(0);
  date.setUTCFullYear(year, 6, 1);

  return formatterOf(locale, { year: "numeric", timeZone: "UTC" }).format(date);
};

/** ISO 8601 の日時を、表示言語の書式で、月だけにする(「12月」「Dec」)。 */
export const formatMonth = (locale: Locale, iso: string): string =>
  formatterOf(locale, { month: "short" }).format(new Date(iso));

/** ISO 8601 の日時から、日だけを、表示言語の書式の数字で返す(「21」)。 */
export const formatDayNumber = (locale: Locale, iso: string): string =>
  formatterOf(locale, { day: "numeric" })
    .formatToParts(new Date(iso))
    .filter((part) => part.type === "day")
    .map((part) => part.value)
    .join("");
