import type { Locale } from "@/i18n/locales";

/** ISO 8601 の日時を、言語の書き方で、日付と時刻にする。 */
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

/** 時差を含まない ISO 8601 の日時(撮影した現地の日時)を、言語の書き方で、日付と時刻にする。 */
export const formatLocalDateTime = (locale: Locale, local: string): string =>
  formatLocal(locale, { dateStyle: "medium", timeStyle: "short" }).format(
    new Date(`${local}Z`),
  );

const localDates = new Map<Locale, Intl.DateTimeFormat>();

/** 時差を含まない ISO 8601 の日時(撮影した現地の日時)を、言語の書き方で、日付にする。 */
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

/** ISO 8601 の日時を、言語の書き方で、月と日と時刻にする。 */
export const formatMonthDayTime = (locale: Locale, iso: string): string =>
  formatterOf(locale, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
