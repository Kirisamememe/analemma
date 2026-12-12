import { ARTICLE_OPENING_MAX_LENGTH } from "@analemma/contract";

import { extractPlainText } from "@/platform/markdown/extract-plain-text";

const truncate = (text: string, max: number): string => {
  if (text.length <= max) return text;

  let result = "";

  for (const char of text) {
    if (result.length + char.length > max) break;

    result += char;
  }

  return result.trimEnd();
};

/** 記事の本文から下書き一覧用の書き出しを作る。 */
export const toArticleOpening = (body: string): string => {
  if (body.trim() === "") return "";

  const plain = extractPlainText(body).replaceAll(/\s+/gv, " ").trim();

  return truncate(plain, ARTICLE_OPENING_MAX_LENGTH);
};
