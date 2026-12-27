import { describe, expect, test } from "bun:test";

import { articleListStatus, imageListStatus } from "@analemma/contract";

import { readListSearch } from "../list-search";

const SEA = "019d0000-0000-7000-8000-00000000000a";
const SKY = "019d0000-0000-7000-8000-00000000000b";

describe("readListSearch", () => {
  test("正しいタグ・一致条件・状態を、書いた順のまま読み、不正な値を除くこと", () => {
    expect(
      readListSearch(
        {
          match: "all",
          statuses: ["unpublished", 123, "published"],
          tags: [SKY, "invalid", null, SEA],
        },
        articleListStatus.options,
      ),
    ).toEqual({
      match: "all",
      statuses: ["unpublished", "published"],
      tags: [SKY, SEA],
    });
  });

  test("1つだけの値を、配列にして読むこと", () => {
    expect(
      readListSearch(
        { statuses: "published", tags: SEA },
        articleListStatus.options,
      ),
    ).toEqual({ statuses: ["published"], tags: [SEA] });
  });

  test("タグ無しを選んだ条件は、そのまま読むこと", () => {
    expect(
      readListSearch({ tags: "untagged" }, articleListStatus.options),
    ).toEqual({
      statuses: [],
      tags: "untagged",
    });
  });

  test("渡した一覧に無い状態を除くこと", () => {
    const search = { statuses: ["published", "processing"] };

    expect(readListSearch(search, articleListStatus.options).statuses).toEqual([
      "published",
    ]);
    expect(readListSearch(search, imageListStatus.options).statuses).toEqual([
      "published",
      "processing",
    ]);
  });
});
