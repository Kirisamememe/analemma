import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";

import { tagsQueryKey } from "@/queries/tags-query";
import { wrapFakeRoute } from "@/testing/create-fake-api";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { failedReply } from "@/testing/fake-routes/fake-replies";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const tags = [{ id: "019b0000-0000-7000-8000-00000000000a", name: "海" }];

test("画像もタグも枚数も読み込めなかったら、画像の知らせだけを出し、1回の操作ですべて取り直す", async () => {
  const server = createImageRoutes({ tags, images: [{ tags }, {}] });
  server.replyNext("admin/images/list", () => failedReply());
  server.replyNext("admin/images/counts", () => failedReply());

  const loadTags = server.routes["admin/tags/list"];
  let areTagsBroken = true;

  const { queryClient } = renderApp({
    path: "/images",
    routes: {
      ...server.routes,
      "admin/tags/list": wrapFakeRoute(loadTags, (input) =>
        areTagsBroken ? failedReply() : loadTags(input),
      ),
    },
  });

  queryClient.setDefaultOptions({ queries: { retry: false } });
  await screen.findByRole("heading", { name: "画像を読み込めませんでした" });
  await waitFor(() => {
    expect(queryClient.isFetching()).toBe(0);
  });
  expect(screen.getAllByRole("alert")).toHaveLength(1);
  expect(screen.queryByRole("button", { name: "すべて" })).toBeNull();
  expect(screen.queryByRole("group", { name: "並べ替え" })).toBeNull();

  areTagsBroken = false;
  await userEvent.click(screen.getByRole("button", { name: "もう一度試す" }));
  await screen.findByRole("list", { name: "画像", busy: false });
  await screen.findByRole("button", { name: "すべて", description: "2枚" });
  expect(screen.queryByRole("alert")).toBeNull();
});

test("条件を選び直した後に画像も枚数も読み込めなかったら、選び直す操作を残し、知らせは1つだけ出す", async () => {
  const server = createImageRoutes({ tags, images: [{ tags }, {}] });
  const { queryClient } = renderApp({ path: "/images", routes: server.routes });
  queryClient.setDefaultOptions({ queries: { retry: false } });
  const tag = await screen.findByRole("button", { name: "海" });
  server.replyNext("admin/images/list", () => failedReply());
  server.replyNext("admin/images/counts", () => failedReply());
  await userEvent.click(tag);
  await screen.findByRole("heading", { name: "画像を読み込めませんでした" });
  await waitFor(() => {
    expect(queryClient.isFetching()).toBe(0);
  });
  expect(screen.getAllByRole("alert")).toHaveLength(1);
  expect(screen.getByRole("button", { name: "海" })).toBe(tag);
});

test("画像を待つ間にタグを読み込めなくても、画像が届くまでは知らせず、届いたら知らせる", async () => {
  const { routes } = createImageRoutes({ tags, images: [{ tags }, {}] });
  const gate = Promise.withResolvers<undefined>();

  const { queryClient } = renderApp({
    path: "/images",
    routes: {
      ...routes,
      "admin/images/list": async (input) => {
        await gate.promise;

        return routes["admin/images/list"](input);
      },
      "admin/tags/list": () => failedReply(),
    },
  });

  queryClient.setDefaultOptions({ queries: { retry: false } });
  await waitFor(() => {
    expect(queryClient.getQueryState(tagsQueryKey())?.status).toBe("error");
  });
  expect(screen.queryByRole("alert")).toBeNull();

  gate.resolve(undefined);
  await screen.findByRole("list", { name: "画像", busy: false });
  expect(await screen.findByText("タグを読み込めませんでした")).toBeDefined();
});
