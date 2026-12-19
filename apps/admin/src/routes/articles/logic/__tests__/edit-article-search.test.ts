import { expect, test } from "bun:test";

import { editArticleSearch } from "../edit-article-search";

test("preview が true のときだけ、プレビューを出す URL として読む", () => {
  expect(editArticleSearch({ preview: true })).toEqual({ preview: true });
  expect(editArticleSearch({ preview: "yes" })).toEqual({});
  expect(editArticleSearch({})).toEqual({});
});
