import { describe, expect, test } from "bun:test";

import {
  articleBody,
  articleDatetime,
  articleSlug,
  articleTitle,
} from "@analemma/contract";

import { toNewArticleInput } from "../new-article";

const make = (now: Date) =>
  toNewArticleInput({ now, title: "新規記事", suffix: "0a1b2c3d" });

describe("toNewArticleInput", () => {
  test("slug は、ローカルの日付と乱数をハイフンでつないだものになる", () => {
    expect(make(new Date(2026, 11, 5, 1, 18)).slug).toBe("20261205-0a1b2c3d");
  });

  test("日付をまたぐ直前と直後で、slug の日付が変わる", () => {
    expect(make(new Date(2026, 11, 31, 23, 59, 59)).slug).toBe(
      "20261231-0a1b2c3d",
    );
    expect(make(new Date(2027, 0, 1, 0, 0, 0)).slug).toBe("20270101-0a1b2c3d");
  });

  test("日時は渡した時刻で、カバーと概要は無い", () => {
    const now = new Date(2026, 11, 5, 1, 18, 49, 123);

    expect(make(now)).toMatchObject({
      datetime: now.toISOString(),
      coverImageId: null,
      summary: null,
    });
  });

  test("本文は、タイトルを H1 にした1行だけになる", () => {
    const { body, title } = make(new Date(2026, 11, 5));

    expect(body).toBe(`# ${title}\n`);
  });

  test("作った値は、contract の検証を通る", () => {
    const input = make(new Date(2026, 11, 5, 1, 18));

    expect(articleSlug.safeParse(input.slug).success).toBe(true);
    expect(articleTitle.safeParse(input.title).success).toBe(true);
    expect(articleDatetime.safeParse(input.datetime).success).toBe(true);
    expect(articleBody.safeParse(input.body).success).toBe(true);
  });
});
