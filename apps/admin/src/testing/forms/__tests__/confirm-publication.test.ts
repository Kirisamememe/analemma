import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, mock, spyOn, test } from "bun:test";

import * as displays from "@/components/shell/ui/hooks/use-is-displayed";
import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";
import { confirmPublication } from "@/testing/forms/confirm-publication";
import { WIDE_LAYOUT } from "@/testing/forms/wide-layout";
import { kind, page } from "@/testing/page-module-samples";
import { renderApp } from "@/testing/render-app";

afterEach(() => {
  cleanup();
  mock.restore();
});

test("公開の確認で公開を選び、Dialog が閉じるまで待つ", async () => {
  spyOn(displays, "useIsDisplayed").mockReturnValue(WIDE_LAYOUT);

  const server = createPageModuleRoutes({ kinds: [kind], pageModules: [page] });

  renderApp({
    path: "/page-modules/" + String(server.pageModules()[0]?.id),
    routes: server.routes,
  });
  await userEvent.click(
    await screen.findByRole("button", { name: "公開する" }),
  );
  await confirmPublication("公開する");

  expect(screen.queryByRole("dialog")).toBeNull();
  await screen.findByText("「紹介」を公開しました。");
});
