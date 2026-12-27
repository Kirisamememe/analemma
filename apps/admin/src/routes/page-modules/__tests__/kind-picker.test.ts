import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";

import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const session = {
  "admin/session/get": () => ({
    output: { expiresAt: "2026-11-23T00:00:00.000Z" },
  }),
};

test("種類を読み込んでいる間を知らせ、読めたら種類と、種類を追加する方法を出す", async () => {
  const pending = Promise.withResolvers<undefined>();
  renderApp({
    path: "/page-modules/new",
    routes: {
      ...session,
      "admin/kinds/list": async () => {
        await pending.promise;
        return {
          output: {
            kinds: [
              {
                name: "article-list",
                label: "記事一覧",
                createdAt: "2026-01-01T00:00:00.000Z",
                updatedAt: "2026-01-01T00:00:00.000Z",
              },
            ],
          },
        };
      },
    },
  });
  expect(await screen.findByText("読み込んでいます")).toBeDefined();
  pending.resolve(undefined);
  expect(await screen.findByRole("button", { name: "記事一覧" })).toBeDefined();
  expect(
    screen.getByRole("heading", {
      name: "ページモジュールの種類を追加するには",
    }),
  ).toBeDefined();
  await userEvent.click(screen.getByText("定義の書き方とコマンド例"));
  expect(
    screen.getByText("analemma push-kinds ./src/lib/kinds.ts"),
  ).toBeDefined();
});
