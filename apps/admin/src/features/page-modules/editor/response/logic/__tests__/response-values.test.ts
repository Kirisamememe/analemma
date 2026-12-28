import { describe, expect, test } from "bun:test";

import type { ApiQueryResult } from "@/api/server-state/server-state";
import { toResponseValues } from "@/features/page-modules/editor/response/logic/response-values";
import type { PublishedValues } from "@/features/page-modules/queries/published-values-query";
import { JsonNote } from "@/features/page-modules/ui/editor/panel/json/logic/json-lines";

const article = {
  slug: "first-snow",
  title: "初雪の朝",
  datetime: "2026-11-28T07:30:00+09:00",
  cover: null,
  summary: null,
  listedIn: [],
};

const read = (loaded: ApiQueryResult<PublishedValues>) =>
  toResponseValues(loaded, {
    loading: "読み込み中",
    failed: "失敗",
    rest: (count) => `ほか${String(count)}件`,
  });

const loadedWith = (total: number) =>
  read({
    _tag: "Loaded",
    data: {
      images: { cover: { available: false } },
      collections: { notes: { articles: [article], total } },
    },
  });

describe("toResponseValues", () => {
  test("読み込んだ値を、中身の ID から引く", () => {
    const values = loadedWith(1);

    expect(values.image("cover")).toEqual({ available: false });
    expect(values.articleCollection("notes")).toEqual([article]);
  });

  test("省かれた記事があれば、残りの件数を続きに書く", () => {
    expect(loadedWith(3).articleCollection("notes")).toEqual([
      article,
      new JsonNote("ほか2件"),
    ]);
  });

  test("まだ届いていない値と、読み込めなかった値は、公開用の値と取り違えない文言にする", () => {
    const failed = {
      _tag: "Failed",
      isRetrying: false,
      retry: () => {},
    } as const;

    expect(loadedWith(1).image("new")).toEqual(new JsonNote("読み込み中"));
    expect(read({ _tag: "Loading" }).articleCollection("notes")).toEqual(
      new JsonNote("読み込み中"),
    );
    expect(read(failed).image("cover")).toEqual(new JsonNote("失敗"));
  });
});
