import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import { RepeatDiff } from "../repeat-diff";

import { renderWithI18n } from "@/testing/render-with-i18n";

afterEach(cleanup);

test("ほかの要素の削除で番号が元と同じになった要素は、同じ番号への移動ではなく、順番の変更として見せる", () => {
  renderWithI18n(
    <RepeatDiff
      items={[
        { _tag: "Moved", id: "x", position: 3, to: 3, summary: "X" },
        { _tag: "Moved", id: "y", position: 4, to: 1, summary: "" },
      ]}
      label="行"
    />,
    "ja",
  );
  expect(screen.getByText("行 3「X」の順番を変更")).toBeDefined();
  expect(screen.getByText("行 4を1番目へ移動")).toBeDefined();
});
