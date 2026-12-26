import { act, cleanup, screen } from "@testing-library/react";
import { afterEach, expect, setSystemTime, test } from "bun:test";

import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";
import { renderApp } from "@/testing/render-app";

afterEach(() => {
  cleanup();
  setSystemTime();
});

const KINDS = [{ name: "page", label: "基本のページ", fields: [] }];

const ABOUT = {
  kind: "page",
  slug: "about",
  title: "About",
  updatedAt: new Date(2026, 11, 26, 10).toISOString(),
};

const NEWS = {
  kind: "page",
  slug: "news",
  title: "News",
  updatedAt: new Date(2026, 11, 27, 8).toISOString(),
};

test("一覧を開いたまま日付が変わっても、増えたカードも含めて、開いた日を今日として最終更新日時を書く", async () => {
  setSystemTime(new Date(2026, 11, 26, 23));
  const server = createPageModuleRoutes({ kinds: KINDS, pageModules: [ABOUT] });

  const { queryClient } = renderApp({
    path: "/page-modules",
    routes: server.routes,
  });

  expect(await screen.findByText("・10:00")).toBeDefined();

  setSystemTime(new Date(2026, 11, 27, 9));

  const next = createPageModuleRoutes({
    kinds: KINDS,
    pageModules: [ABOUT, NEWS],
  });

  server.replyNext("admin/pageModules/list", () =>
    next.routes["admin/pageModules/list"](undefined),
  );
  await act(async () => {
    await queryClient.refetchQueries();
  });

  expect(await screen.findByText("・12月27日")).toBeDefined();
  expect(screen.getByText("・10:00")).toBeDefined();
});
