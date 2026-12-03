import { describe, expect, test } from "bun:test";

import { findFractionalLengths } from "@analemma/markdown-theme/testing";

import { sourceStyles } from "../editor/source-theme";
import { wysiwygStyles } from "../wysiwyg/wysiwyg-theme";

describe("文字の大きさと行の高さ", () => {
  test.each([
    ["WYSIWYG エディタ", wysiwygStyles],
    ["ソースエディタ", sourceStyles],
  ] as const)(
    "%s の、文字の大きさ・行の高さ・縦の余白が、1rem が 16px のときに、整数の px になること",
    (_, styles) => {
      expect(findFractionalLengths(styles)).toEqual([]);
    },
  );
});
