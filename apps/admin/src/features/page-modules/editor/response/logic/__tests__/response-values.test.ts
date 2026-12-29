import { describe, expect, test } from "bun:test";

import type { ApiQueryResult } from "@/api/server-state/server-state";
import {
  toCopiedValues,
  toShownValues,
} from "@/features/page-modules/editor/response/logic/response-values";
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
  toShownValues(loaded, {
    loading: "読み込み中",
    failed: "失敗",
    rest: (count) => `ほか${String(count)}件`,
  });

const loadedWith = (total: number): ApiQueryResult<PublishedValues> => ({
  _tag: "Loaded",
  data: {
    images: { cover: { available: false } },
    collections: { notes: Array.from({ length: total }, () => article) },
  },
});

describe("toShownValues", () => {
  test("読み込んだ値を、中身の ID から引く", () => {
    const values = read(loadedWith(3));

    expect(values.image("cover")).toEqual({ available: false });
    expect(values.articleCollection("notes")).toEqual([
      article,
      article,
      article,
    ]);
  });

  test("記事が3件より多ければ、残りの件数を続きに書く", () => {
    expect(read(loadedWith(5)).articleCollection("notes")).toEqual([
      article,
      article,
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

    expect(read(loadedWith(1)).image("new")).toEqual(
      new JsonNote("読み込み中"),
    );
    expect(read({ _tag: "Loading" }).articleCollection("notes")).toEqual(
      new JsonNote("読み込み中"),
    );
    expect(read(failed).image("cover")).toEqual(new JsonNote("失敗"));
  });
});

describe("toCopiedValues", () => {
  const references = { imageIds: ["cover"], collectionTagIds: ["notes"] };

  test("記事を省かずに、すべて渡す", () => {
    const values = toCopiedValues(loadedWith(5), references);

    expect(values?.articleCollection("notes")).toHaveLength(5);
  });

  test("まだ届いていない値があれば渡さず、何も指していなければ、読み込みを待たない", () => {
    expect(
      toCopiedValues(loadedWith(1), { ...references, imageIds: ["new"] }),
    ).toBeUndefined();
    expect(toCopiedValues({ _tag: "Loading" }, references)).toBeUndefined();
    expect(
      toCopiedValues(
        { _tag: "Loading" },
        { imageIds: [], collectionTagIds: [] },
      ),
    ).toBeDefined();
  });
});
