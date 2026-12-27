import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, spyOn, test } from "bun:test";

import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";
import { page } from "@/testing/page-module-samples";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

test("変えたフィールドの名前を押すと、その欄を見せて、最初の入力欄に focus を移す", async () => {
  const server = createPageModuleRoutes({
    kinds: [
      {
        name: page.kind,
        label: "紹介",
        fields: [
          {
            type: "repeat",
            key: "rows",
            label: "行",
            fields: [{ type: "text", key: "body", label: "本文" }],
          },
        ],
      },
    ],
    pageModules: [
      { ...page, content: { rows: [{ body: "1" }, { body: "2" }] } },
    ],
  });

  renderApp({
    path: "/page-modules/" + String(server.pageModules()[0]?.id),
    routes: server.routes,
  });

  const second = within(await screen.findByRole("group", { name: "行 2" }));
  const body = second.getByRole("textbox", { name: "本文" });

  await userEvent.type(body, "!");
  await userEvent.type(screen.getByRole("textbox", { name: "タイトル" }), "!");

  using scroll = spyOn(Element.prototype, "scrollIntoView");

  await userEvent.click(screen.getByRole("button", { name: "行 2 / 本文" }));
  expect(scroll).toHaveBeenCalledTimes(1);
  expect(document.activeElement).toBe(body);
});
