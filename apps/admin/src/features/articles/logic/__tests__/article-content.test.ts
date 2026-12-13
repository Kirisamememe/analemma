import { describe, expect, test } from "bun:test";

import { toArticleContent, toArticleFields } from "../article-content";

const FIELDS = {
  slug: "winter-morning",
  title: "冬の朝",
  datetime: "2026-12-08T09:00:00+09:00",
  coverImageId: "019c0000-0000-7000-8000-0000000000b1",
  summary: "朝の散歩の記録",
};

describe("記事情報の欄と送る内容", () => {
  test("欄の値と本文を、そのまま送る内容にする", () => {
    expect(toArticleContent(FIELDS, "# 冬の朝\n")).toEqual({
      ...FIELDS,
      body: "# 冬の朝\n",
    });
  });

  test("空か空白だけの slug・タイトル・概要は null にする", () => {
    expect(
      toArticleContent(
        { ...FIELDS, slug: "", title: "  ", summary: "\n\t" },
        "",
      ),
    ).toMatchObject({ slug: null, title: null, summary: null });
  });

  test("空白だけでない欄は、前後の空白も残す(打っている途中の値を変えない)", () => {
    expect(toArticleContent({ ...FIELDS, title: "冬の朝 " }, "")).toMatchObject(
      { title: "冬の朝 " },
    );
  });

  test("送る内容を欄の値に戻すと、null は空の欄になる", () => {
    expect(
      toArticleFields({
        ...FIELDS,
        slug: null,
        title: null,
        summary: null,
        body: "",
      }),
    ).toEqual({ ...FIELDS, slug: "", title: "", summary: "" });
  });
});
