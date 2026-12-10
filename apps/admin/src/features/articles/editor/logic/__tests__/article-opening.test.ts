import { describe, expect, test } from "bun:test";

import { openArticle } from "../article-opening";

import type { ArticleDetail } from "@/features/articles/queries/article-query";
import type { ArticleBackup } from "@/features/articles/saving/article-backup";

const UPDATED_AT = "2026-12-05T01:00:00.000Z";

const PUBLISHED: ArticleDetail = {
  id: "019c0000-0000-7000-8000-000000000001",
  status: "published",
  slug: "winter-morning",
  title: "冬の朝",
  datetime: "2026-12-05T10:00:00+09:00",
  coverImageId: null,
  summary: null,
  tags: [],
  publishedAt: "2026-12-05T01:00:00.000Z",
  createdAt: "2026-12-04T01:00:00.000Z",
  updatedAt: UPDATED_AT,
  body: "# 冬の朝\n\n公開した本文",
};

const backupOn = (updatedAt: string): ArticleBackup => ({
  id: PUBLISHED.id,
  updatedAt,
  slug: "winter-morning",
  title: null,
  datetime: "2026-12-05T10:00:00+09:00",
  coverImageId: null,
  summary: "書きかけの概要",
  body: "公開した後の書きかけ",
});

const BACKED_UP_AT = "2026-12-06T03:00:00.000Z";

describe("openArticle", () => {
  test("server の記事と同じ版を元にした書きかけがあれば、書きかけの内容と、残した日時で開く", () => {
    const backup = backupOn(UPDATED_AT);

    expect(
      openArticle(PUBLISHED, {
        _tag: "Found",
        value: backup,
        savedAt: BACKED_UP_AT,
      }),
    ).toEqual({
      content: backup,
      restoredAt: BACKED_UP_AT,
      backupSavedAt: BACKED_UP_AT,
    });
  });

  test("書きかけの後に server の記事が変わっていたら、書きかけを使わずに server の記事を開き、置き換えるために書きかけを書いた日時を返す", () => {
    expect(
      openArticle(PUBLISHED, {
        _tag: "Found",
        value: backupOn("2026-12-04T01:00:00.000Z"),
        savedAt: BACKED_UP_AT,
      }),
    ).toEqual({
      content: PUBLISHED,
      restoredAt: null,
      backupSavedAt: BACKED_UP_AT,
    });
  });

  test("手元の記事より新しい版を元にした書きかけがあれば、server の記事を開き、書きかけを書いた日時を返さない(次の保存で上書きしない)", () => {
    expect(
      openArticle(PUBLISHED, {
        _tag: "Found",
        value: backupOn("2026-12-06T01:00:00.000Z"),
        savedAt: BACKED_UP_AT,
      }),
    ).toEqual({
      content: PUBLISHED,
      restoredAt: null,
      backupSavedAt: null,
    });
  });

  test("書きかけが無いか読めなければ、server の記事を開く", () => {
    for (const backup of [{ _tag: "Missing" }, { _tag: "Failed" }] as const) {
      expect(openArticle(PUBLISHED, backup)).toEqual({
        content: PUBLISHED,
        restoredAt: null,
        backupSavedAt: null,
      });
    }
  });
});
