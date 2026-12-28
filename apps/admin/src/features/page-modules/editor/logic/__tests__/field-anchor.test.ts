import { expect, test } from "bun:test";

import { fieldAnchorId } from "@/features/page-modules/editor/logic/field-anchor";

test("場所ごとに違う ID を作る", () => {
  expect(fieldAnchorId("title")).not.toBe(fieldAnchorId("content.title"));
});
