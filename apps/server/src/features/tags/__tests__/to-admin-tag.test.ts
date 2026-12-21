import { expect, test } from "bun:test";

import { toAdminTag } from "@/features/tags/to-admin-tag";

const tag = { id: "019b0000-0000-7000-8000-000000000001", name: "海" };

test("固定の順番を持つタグだけを固定タグとして返し、順番が0でも固定タグとする", () => {
  expect(
    [0, 3, null].map(
      (pinnedPosition) => toAdminTag({ ...tag, pinnedPosition }).pinned,
    ),
  ).toEqual([true, true, false]);
  expect(toAdminTag({ ...tag, pinnedPosition: null })).toEqual({
    ...tag,
    pinned: false,
  });
});
