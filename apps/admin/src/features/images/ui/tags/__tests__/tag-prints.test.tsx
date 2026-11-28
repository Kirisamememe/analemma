import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import { TagPrints } from "../tag-prints";

afterEach(cleanup);

test("使用中のタグには2枚まで写真を添え、未使用のタグは空の枠で示す", () => {
  const view = render(<TagPrints sources={["a", "b", "c"]} />);
  expect(
    view
      .getAllByRole("presentation", { hidden: true })
      .map((photo) => photo.getAttribute("src")),
  ).toEqual(["a", "b"]);
  view.rerender(<TagPrints sources={[]} />);
  expect(view.queryAllByRole("presentation", { hidden: true })).toHaveLength(0);
});
