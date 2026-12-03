import { expect, test } from "bun:test";

import { findFractionalLengths } from "@analemma/markdown-theme/testing";

import { markdownStyles } from "../markdown-styles";

test("文字の大きさ・行の高さ・縦の余白が、1rem が 16px のときに、整数の px になること", () => {
  expect(findFractionalLengths(markdownStyles)).toEqual([]);
});
