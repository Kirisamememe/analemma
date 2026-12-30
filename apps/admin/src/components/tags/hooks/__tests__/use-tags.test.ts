import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import { useTags } from "../use-tags";

import { createTestApp } from "@/testing/create-test-app";
import { createTagRoutes } from "@/testing/fake-routes/create-tag-routes";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

test("画像と記事のタグを、それぞれの件数の多い順に別々に読む", async () => {
  const photo = { id: "019b0000-0000-7000-8000-000000000001", name: "写真" };
  const diary = { id: "019b0000-0000-7000-8000-000000000002", name: "手記" };

  const { routes } = createTagRoutes({
    tags: [photo, diary],
    uses: { images: () => [[photo.id]], articles: () => [[diary.id]] },
  });

  const app = createTestApp({ path: "/", routes });
  await app.router.load();

  const { result } = renderHook(
    () => [useTags("images"), useTags("articles")],
    { wrapper: withAppProviders(app) },
  );

  await waitFor(() => {
    expect(
      result.current.map((tags) =>
        tags._tag === "Loaded" ? tags.data.tags.map(({ name }) => name) : [],
      ),
    ).toEqual([
      ["写真", "手記"],
      ["手記", "写真"],
    ]);
  });
});
