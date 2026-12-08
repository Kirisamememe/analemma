import type { MessageKey } from "@/i18n/use-translate";

/** 選んでいる文字から、リンクの文字の初めの値を作る。 */
export const linkTextFrom = (selected: string): string =>
  selected.replaceAll(/\s*[\r\n]+\s*/gv, " ").trim();

/** リンク先の URL を確かめ、空なら知らせの訳のキーを返す。 */
export const checkLinkUrl = (value: string): MessageKey | undefined =>
  value.trim() === "" ? "articles.editor.link.urlRequired" : undefined;
