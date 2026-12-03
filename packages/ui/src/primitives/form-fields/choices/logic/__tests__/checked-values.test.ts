import { expect, test } from "bun:test";

import { checkedValues } from "../checked-values";

const OPTIONS = [
  { value: "published" },
  { value: "unpublished" },
  { value: "failed" },
] as const;

test("チェックした値を、選べる値の順に並べ直し、選べない値を除く", () => {
  expect(checkedValues(OPTIONS, ["failed", "other", "published"])).toEqual([
    "published",
    "failed",
  ]);
});
