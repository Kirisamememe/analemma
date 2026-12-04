import { describe, expect, test } from "bun:test";

import { articleSearch } from "../article-search";

const SEA = "019d0000-0000-7000-8000-00000000000a";
const SKY = "019d0000-0000-7000-8000-00000000000b";

describe("articleSearch", () => {
  test("正しい並び順・状態・タグ・一致条件を正規化し、不正な値を除く", () => {
    expect(
      articleSearch({
        order: "published",
        statuses: ["unpublished", "published", "draft", 123],
        tags: [SKY.toUpperCase(), "invalid", SEA, SKY],
        match: "all",
      }),
    ).toEqual({
      order: "published",
      statuses: ["published", "unpublished"],
      tags: [SEA, SKY],
      match: "all",
    });
  });

  test("単独の文字列・タグ無し・既定の値・空の条件を整える", () => {
    expect(
      articleSearch({
        order: "written",
        statuses: "unpublished",
        tags: "untagged",
        match: "all",
      }),
    ).toEqual({
      statuses: ["unpublished"],
      tags: "untagged",
    });

    expect(articleSearch({})).toEqual({});
  });
});
