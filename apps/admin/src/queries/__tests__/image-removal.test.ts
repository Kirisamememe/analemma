import { QueryClient } from "@tanstack/react-query";
import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import { removeImageFromLists } from "../image-removal";

import { useApiCache } from "@/api/server-state/server-state";
import { withQueryClient } from "@/testing/hook-wrappers";

afterEach(cleanup);

test("消えた画像を絞り込んだ一覧からも外し、枚数・タグ・記事の一覧を変更の前のまま使わせない", async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const page = { images: [{ id: "a" }, { id: "b" }], nextCursor: null };

  const lists = [
    ["admin", "images", "list"],
    ["admin", "images", "list", "filtered", { order: "taken" }],
  ];

  const related = [
    ["admin", "images", "counts", {}],
    ["admin", "tags", "list"],
    ["admin", "articles", "list"],
    ["admin", "articles", "drafts"],
  ];

  for (const key of lists) {
    client.setQueryData(key, { pages: [page], pageParams: [undefined] });
  }

  for (const key of related) {
    client.setQueryData(key, {});
  }

  const { result } = renderHook(() => useApiCache(), {
    wrapper: withQueryClient(client),
  });

  await removeImageFromLists(result.current, "a");

  for (const key of lists) {
    expect(client.getQueryData(key)).toMatchObject({
      pages: [{ images: [{ id: "b" }] }],
    });
  }

  for (const key of related) {
    expect(client.getQueryState(key)?.isInvalidated).toBe(true);
  }
});
