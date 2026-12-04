import { describe, expect, test } from "bun:test";

import { lastPageIndex, previewImagesPage } from "../image-pages";

import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";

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

test("仮表示でもタグと状態の両方で絞り、変換失敗には読み取り失敗と変換の中断を含める", () => {
  const tags = [{ id: "019b0000-0000-7000-8000-00000000000a", name: "海" }];

  const server = createImageRoutes([
    { title: "港", tags },
    { title: "浜", status: "unreadable", tags },
    { title: "岬", status: "interrupted", tags },
    { title: "月", status: "interrupted" },
  ]);

  const preview = previewImagesPage(
    [{ images: [...server.images()], nextCursor: null }],
    { tags: tags.map(({ id }) => id), statuses: ["failed"] },
  );

  expect(preview?.images.map(({ title }) => title)).toEqual(["浜", "岬"]);
});
