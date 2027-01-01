import {
  cleanup,
  renderHook,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";

import { usePageOperations } from "@/features/page-modules/editor/operations/hooks/use-page-operations";
import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";
import { confirmPublication } from "@/testing/forms/confirm-publication";
import { kind, page } from "@/testing/page-module-samples";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const INFO = "ページモジュール情報";

const openPopover = async () => {
  await userEvent.click(await screen.findByRole("button", { name: INFO }));

  return within(await screen.findByRole("dialog", { name: INFO }));
};

test("公開のリクエストを送信している間に Popover を開き直しても、送信中のまま見せる", async () => {
  const server = createPageModuleRoutes({ kinds: [kind], pageModules: [page] });
  const id = String(server.pageModules()[0]?.id);
  const publishing = Promise.withResolvers<undefined>();

  renderApp({ path: "/page-modules/" + id, routes: server.routes });
  server.replyNext("admin/pageModules/publish", async () => {
    await publishing.promise;

    return server.routes["admin/pageModules/publish"]({ id });
  });

  const popover = await openPopover();

  await userEvent.click(popover.getByRole("button", { name: "公開する" }));
  await confirmPublication("公開する");
  await userEvent.keyboard("{Escape}");
  await waitFor(() => {
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  const reopened = await openPopover();

  expect(reopened.getByRole("progressbar")).toBeDefined();
  publishing.resolve(undefined);
  expect(await reopened.findByText("公開中")).toBeDefined();
});

test("編集の画面の外で呼ぶと、throw する", () => {
  expect(() => renderHook(() => usePageOperations())).toThrow(
    "PageOperationsProvider",
  );
});
