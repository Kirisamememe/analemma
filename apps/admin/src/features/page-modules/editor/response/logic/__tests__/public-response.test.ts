import { expect, test } from "bun:test";

import { toPublicResponse } from "@/features/page-modules/editor/response/logic/public-response";

const values = { slug: "about", title: " 紹介 " };

test("保存したときと同じくタイトルの前後の空白を除き、公開 API の応答の形に並べる", () => {
  const page = {
    publishedAt: "2026-03-01T09:00:00.000Z",
    updatedAt: "2026-03-02T09:00:00.000Z",
  };

  expect(
    toPublicResponse({ kind: "page", page, values, content: { lead: "a" } }),
  ).toEqual({
    kind: "page",
    slug: "about",
    title: "紹介",
    ...page,
    content: { lead: "a" },
  });
});

test("まだ保存していないページでは、日時を null にする", () => {
  expect(
    toPublicResponse({ kind: "page", page: undefined, values, content: {} }),
  ).toMatchObject({ publishedAt: null, updatedAt: null });
});
