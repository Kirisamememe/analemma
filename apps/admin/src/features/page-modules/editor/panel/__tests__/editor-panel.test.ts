import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, mock, spyOn, test } from "bun:test";

import { articleList } from "@analemma/contract";

import * as displays from "@/components/shell/ui/hooks/use-is-displayed";
import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";
import { WIDE_LAYOUT } from "@/testing/forms/wide-layout";
import { kind, page } from "@/testing/page-module-samples";
import { renderApp } from "@/testing/render-app";

const NativeResizeObserver = globalThis.ResizeObserver;

beforeEach(() => {
  spyOn(displays, "useIsDisplayed").mockReturnValue(WIDE_LAYOUT);
});

afterEach(() => {
  cleanup();
  mock.restore();
  globalThis.ResizeObserver = NativeResizeObserver;
});

const findInfo = async () =>
  within(await screen.findByRole("region", { name: "ページモジュールの情報" }));

const edit = async () => {
  const server = createPageModuleRoutes({ kinds: [kind], pageModules: [page] });

  renderApp({
    path: "/page-modules/" + String(server.pageModules()[0]?.id),
    routes: server.routes,
  });

  return findInfo();
};

test("編集の画面では、見出しの下に種類を、情報の欄に公開した日時・最終更新日時・作成日時を出す", async () => {
  const info = await edit();

  expect(info.getAllByRole("term").map((term) => term.textContent)).toEqual([
    "定義の最終更新",
    "公開した日時",
    "最終更新日時",
    "作成日時",
  ]);
  expect(screen.getByText("種類").parentElement?.textContent).toBe(
    "種類" + kind.label,
  );
  expect(screen.queryByRole("button", { name: "選び直す" })).toBeNull();
});

test("作成の画面では日時を出さず、公開できず、種類を選び直せる", async () => {
  const { history } = renderApp({
    path: "/page-modules/new?kind=" + articleList.definition.name,
    routes: createPageModuleRoutes({ kinds: [articleList.definition] }).routes,
  });

  const info = await findInfo();

  expect(info.getAllByRole("term").map((term) => term.textContent)).toEqual([
    "定義の最終更新",
  ]);
  expect(
    info.getByRole("button", { name: "公開する" }).hasAttribute("disabled"),
  ).toBe(true);

  await userEvent.click(screen.getByRole("button", { name: "選び直す" }));
  await waitFor(() => {
    expect(history.location.search).toBe("");
  });
});

test("取得のコードは入力中の slug に合わせて替わり、そのままコピーできる", async () => {
  using write = spyOn(navigator.clipboard, "writeText").mockResolvedValue(
    undefined,
  );

  const info = await edit();

  await userEvent.type(screen.getByRole("textbox", { name: "slug" }), "-2");

  const code = 'pageModules.get(profile, "about-2")';

  expect(info.getByText(code)).toBeDefined();
  await userEvent.click(info.getByRole("button", { name: "コードをコピー" }));
  expect(write.mock.calls).toEqual([[code]]);
  expect(
    await info.findByText("コードをクリップボードにコピーしました。"),
  ).toBeDefined();
});

test("コピーできなければ、手でコピーするように知らせる", async () => {
  using write = spyOn(navigator.clipboard, "writeText").mockRejectedValue(
    new DOMException("denied", "NotAllowedError"),
  );

  const info = await edit();

  await userEvent.click(info.getByRole("button", { name: "コードをコピー" }));
  expect(
    await screen.findByText(/コードを選んで、手でコピーしてください/v),
  ).toBeDefined();
  expect(write).toHaveBeenCalled();
});

const WIDE_ENTRY: ResizeObserverEntry = {
  target: document.body,
  contentRect: new DOMRect(0, 0, 336, 1),
  borderBoxSize: [],
  contentBoxSize: [],
  devicePixelContentBoxSize: [],
};

const editNarrow = async () => {
  mock.restore(); // 広い画面の欄を出さない

  const server = createPageModuleRoutes({ kinds: [kind], pageModules: [page] });

  renderApp({
    path: "/page-modules/" + String(server.pageModules()[0]?.id),
    routes: server.routes,
  });
  await screen.findByRole("textbox", { name: "タイトル" });
};

const openPopover = async () => {
  await userEvent.click(
    screen.getByRole("button", { name: "ページモジュールの情報" }),
  );

  return screen.findByRole("dialog", { name: "ページモジュールの情報" });
};

test("狭い画面では、欄を帯のボタンから開き、フィールドの名前を押すと、閉じてからその入力欄に移る", async () => {
  await editNarrow();
  expect(
    screen.queryByRole("region", { name: "ページモジュールの情報" }),
  ).toBeNull();

  const title = screen.getByRole("textbox", { name: "タイトル" });

  await userEvent.type(title, "!");
  const popover = await openPopover();

  await userEvent.click(
    within(popover).getByRole("button", { name: "タイトル" }),
  );
  await waitFor(() => {
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(title);
  });
});

test("Popover を開いたまま画面が広くなったら、Popover を片付けて、右の欄に替える", async () => {
  const callbacks: ResizeObserverCallback[] = [];

  class RecordingObserver extends NativeResizeObserver {
    constructor(callback: ResizeObserverCallback) {
      super(callback);
      callbacks.push(callback);
    }
  }

  Object.assign(globalThis, { ResizeObserver: RecordingObserver });
  await editNarrow();
  await openPopover();

  act(() => {
    for (const callback of callbacks) {
      callback([WIDE_ENTRY], new NativeResizeObserver(() => {}));
    }
  });
  expect(screen.queryByRole("dialog")).toBeNull();
  await findInfo();
});
