import { QueryClient } from "@tanstack/react-query";
import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import { changeArticleTag, refreshArticleTags } from "../article-tags";

import { useApiCache } from "@/api/server-state/server-state";
import { createFakeApi } from "@/testing/create-fake-api";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { withQueryClient } from "@/testing/hook-wrappers";

afterEach(cleanup);

const WINTER = { id: "019c0000-0000-7000-8000-0000000000a1", name: "冬" };

const setUp = async () => {
  const { api } = createFakeApi(
    createArticleRoutes({
      articles: [{ title: "冬の朝", datetime: "2026-12-01T00:00:00Z" }],
      tags: [WINTER],
    }).routes,
  );

  const { drafts } = await api.admin.articles.drafts();
  const id = drafts[0]?.id ?? "";

  return {
    api,
    id,
    tagIds: async () =>
      (await api.admin.articles.get({ id })).tags.map((tag) => tag.id),
  };
};

test("記事にタグを付け、同じタグを外す", async () => {
  const { api, id, tagIds } = await setUp();
  const change = { id, tagId: WINTER.id };

  expect(
    await changeArticleTag(api, { ...change, assigned: true }),
  ).toMatchObject({ _tag: "Succeeded" });
  expect(await tagIds()).toEqual([WINTER.id]);

  await changeArticleTag(api, { ...change, assigned: false });
  expect(await tagIds()).toEqual([]);
});

test("記事かタグが無ければ、NOT_FOUND を呼び出し元に返す", async () => {
  const { api, id } = await setUp();

  expect(
    await changeArticleTag(api, {
      id,
      tagId: crypto.randomUUID(),
      assigned: true,
    }),
  ).toMatchObject({ _tag: "Failed", code: "NOT_FOUND" });
});

test("付け外しの後に、タグの一覧・記事の一覧・下書きの棚を取り直し、開いている記事は取り直さない", async () => {
  const client = new QueryClient();
  const loads: string[] = [];

  const keys = [
    ["admin", "tags", "list"],
    ["admin", "articles", "list"],
    ["admin", "articles", "drafts"],
    ["admin", "articles", "detail", "1"],
  ];

  await Promise.all(
    keys.map((queryKey) =>
      client.query({
        queryKey,
        queryFn: () => {
          loads.push(queryKey.join("/"));

          return {};
        },
      }),
    ),
  );

  const { result } = renderHook(() => useApiCache(), {
    wrapper: withQueryClient(client),
  });

  loads.length = 0;
  await refreshArticleTags(result.current);

  expect(loads.toSorted()).toEqual([
    "admin/articles/drafts",
    "admin/articles/list",
  ]);
  expect(client.getQueryState(keys[0] ?? [])?.isInvalidated).toBe(true);
});
