import { describe, expect, test } from "bun:test";
import type { z } from "zod";

import {
  articleBody,
  articleDraftSlug,
  articleSlug,
  articleSummaryText,
  articleTitle,
} from "../articles/article-values";
import { imageAlt, imageDescription, imageTitle } from "../images/image-values";
import { longTextValue, textValue, urlValue } from "../kinds/content-values";
import { displayLabel, fieldDefinitions } from "../kinds/field-definition";
import {
  pageModuleSlug,
  pageModuleTitle,
} from "../page-modules/page-module-values";
import { tagName } from "../tags/tag-values";

type Messages = (value: string) => readonly string[];

const SINGLE_LINE_ERROR = "改行と制御文字は使えない";
const MULTI_LINE_ERROR = "改行とタブを除く制御文字は使えない";
const SURROGATE_ERROR = "対になっていないサロゲートは使えない";
const KEBAB_CASE_ERROR = "英小文字・数字・ハイフンで書く";

const toMessages = (result: z.ZodSafeParseResult<unknown>): string[] =>
  result.error?.issues.map(({ message }) => message) ?? [];

const messagesOf =
  (schema: z.ZodType): Messages =>
  (value) =>
    toMessages(schema.safeParse(value));

const selectOptionValue: Messages = (value) =>
  toMessages(
    fieldDefinitions.safeParse([
      {
        key: "size",
        label: "大きさ",
        type: "select",
        options: [{ value, label: "大" }],
      },
    ]),
  );

describe("1行の文字列", () => {
  test.each<[string, Messages]>([
    ["下書きの記事の slug", messagesOf(articleDraftSlug)],
    ["記事のタイトル", messagesOf(articleTitle)],
    ["ページモジュールのタイトル", messagesOf(pageModuleTitle)],
    ["タグの名前", messagesOf(tagName)],
    ["画像のタイトル", messagesOf(imageTitle)],
    ["画像の alt", messagesOf(imageAlt)],
    ["テキストのフィールドの値", messagesOf(textValue)],
    ["URL のフィールドの値", messagesOf(urlValue)],
    ["種類・フィールド・選択肢のラベル", messagesOf(displayLabel)],
    ["選択肢の値", selectOptionValue],
  ])(
    "%s は、改行・制御文字・対になっていないサロゲートを、この順の文言で断ること",
    (_, messages) => {
      expect(messages("山\n海")).toEqual([SINGLE_LINE_ERROR]);
      expect(messages("山\u0000海")).toEqual([SINGLE_LINE_ERROR]);
      expect(messages("山\uD800")).toEqual([SURROGATE_ERROR]);
      expect(messages("山\u0000\uD800")).toEqual([
        SINGLE_LINE_ERROR,
        SURROGATE_ERROR,
      ]);
    },
  );
});

describe("複数行の文字列", () => {
  test.each<[string, Messages]>([
    ["記事の概要", messagesOf(articleSummaryText)],
    ["記事の本文", messagesOf(articleBody)],
    ["画像の説明", messagesOf(imageDescription)],
    ["長いテキストのフィールドの値", messagesOf(longTextValue)],
  ])(
    "%s は、改行とタブを受け、ほかの制御文字と対になっていないサロゲートを、この順の文言で断ること",
    (_, messages) => {
      expect(messages("山\n海\r\n\t空")).toEqual([]);
      expect(messages("山\u0000海")).toEqual([MULTI_LINE_ERROR]);
      expect(messages("山\uD800")).toEqual([SURROGATE_ERROR]);
      expect(messages("山\u0000\uD800")).toEqual([
        MULTI_LINE_ERROR,
        SURROGATE_ERROR,
      ]);
    },
  );
});

describe("kebab-case の slug", () => {
  test.each<[string, Messages]>([
    ["記事の slug", messagesOf(articleSlug)],
    ["ページモジュールの slug", messagesOf(pageModuleSlug)],
  ])(
    "%s は、英小文字・数字と間のハイフンを受け、ほかの書き方を断ること",
    (_, messages) => {
      expect(messages("spring-2026")).toEqual([]);

      for (const invalid of ["Spring", "spring_2026", "-spring", "a--b"]) {
        expect(messages(invalid)).toEqual([KEBAB_CASE_ERROR]);
      }
    },
  );
});
