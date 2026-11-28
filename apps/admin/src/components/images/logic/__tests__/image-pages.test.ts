import { describe, expect, test } from "bun:test";

import { lastPageIndex } from "../image-pages";

const page = (...ids: string[]) => ({ images: ids.map((id) => ({ id })) });

describe("lastPageIndex", () => {
  test("続きがある間は、最後のページを決めない", () => {
    expect(lastPageIndex([page("3"), page("2")], true)).toBeUndefined();
  });

  test("読んだページが無ければ、続きが無くても、最後のページを決めない", () => {
    expect(lastPageIndex([], false)).toBeUndefined();
  });

  test("続きが無ければ、読んだ最後のページの番号を返す", () => {
    expect(lastPageIndex([page("3"), page("2")], false)).toBe(1);
  });

  test("続きがあると返っても、最後に読んだページが空なら、そのページを最後とする", () => {
    expect(lastPageIndex([page("3"), page()], true)).toBe(1);
  });
});
