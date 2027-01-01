import type { MessageKey } from "@/i18n/use-translate";

/** 選んでいる文字から、リンクの文字の初期値を作る。 */
export const linkTextFrom = (selected: string): string =>
  selected.replaceAll(/\s*[\r\n]+\s*/gv, " ").trim();

/** リンク先の URL を確かめ、空ならエラーメッセージの翻訳キーを返す。 */
export const checkLinkUrl = (value: string): MessageKey | undefined =>
  value.trim() === "" ? "articles.editor.link.urlRequired" : undefined;
