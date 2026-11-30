import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test } from "bun:test";

import type { FakeReply } from "@/testing/create-fake-api";
import {
  createImageRoutes,
  type FakeImageSeed,
} from "@/testing/fake-routes/create-image-routes";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const IMAGES: readonly FakeImageSeed[] = [
  { title: "夕暮れの稜線" },
  { title: "港の灯り", alt: "夜の港" },
  { title: "雪の参道" },
];

const setUp = (at: number | string) => {
  const server = createImageRoutes(IMAGES);

  const path =
    typeof at === "string" ? at : `/images/${server.images()[at]?.id ?? ""}`;

  const { history, calls } = renderApp({ path, routes: server.routes });

  return { server, history, calls, ids: server.images().map(({ id }) => id) };
};

const expectLinkFocus = (name: string) =>
  waitFor(() => {
    expect(document.activeElement).toBe(screen.getByRole("link", { name }));
  });

const heading = async (name: string) =>
  screen.findByRole("heading", { level: 1, name });

describe("ImageViewerPage", () => {
  test("画像の URL を直接開くと、セッション確認の応答を待たずに画像を見る画面を描く", async () => {
    const server = createImageRoutes(IMAGES);
    const session = Promise.withResolvers<FakeReply<"admin/session/get">>();

    const { calls } = renderApp({
      path: `/images/${server.images()[0]?.id ?? ""}`,
      routes: { ...server.routes, "admin/session/get": () => session.promise },
    });

    await heading("夕暮れの稜線");
    expect(calls).toContain("admin/session/get");
    session.resolve({ output: { expiresAt: "2026-01-08T00:00:00.000Z" } });
  });

  test("撮影の情報の下でタグを作って付け、名前をクリックしても保ち、右端のボタンで外せる", async () => {
    const server = createImageRoutes([{ title: "山の風景" }]);
    renderApp({
      path: `/images/${server.images()[0]?.id ?? ""}`,
      routes: server.routes,
    });
    const user = userEvent.setup();
    const add = await screen.findByRole("button", { name: "タグを付ける" });
    const shot = screen.getByRole("heading", { name: "撮影の情報" });
    expect(
      shot.compareDocumentPosition(add) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    await user.click(add);
    const search = await screen.findByRole("textbox", { name: "タグを検索" });
    await user.type(search, "冬");
    await user.click(
      screen.getByRole("button", { name: "「冬」を作成して付ける" }),
    );
    await screen.findByRole("button", { name: "冬を選択から外す" });
    await user.keyboard("{Escape}");
    await user.click(screen.getByText("冬"));
    expect(server.images()[0]?.tags.map(({ name }) => name)).toEqual(["冬"]);
    await user.click(
      screen.getByRole("button", { name: "冬をこの画像から外す" }),
    );
    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: "冬をこの画像から外す" }),
      ).toBeNull();
    });
    expect(server.images()[0]?.tags).toEqual([]);
    expect(document.activeElement).toBe(add);
  });

  test("一覧から画像を開き、キーボードで前後に移って同じ方向のリンクに戻れる", async () => {
    const { history, ids } = setUp("/images");

    await userEvent.click(
      await screen.findByRole("link", { name: /夕暮れの稜線/v }),
    );
    await heading("夕暮れの稜線");
    expect(history.location.pathname).toBe(`/images/${ids[0] ?? ""}`);
    const user = userEvent.setup();
    const next = await screen.findByRole("link", { name: "次の画像" });

    act(() => {
      next.focus();
    });
    await user.keyboard("{Enter}");
    await heading("港の灯り");
    await expectLinkFocus("次の画像");
    await user.keyboard("{Enter}");
    await heading("雪の参道");
    expect(history.location.pathname).toBe(`/images/${ids[2] ?? ""}`);
    expect(screen.queryByRole("link", { name: "次の画像" })).toBeNull();
    await expectLinkFocus("前の画像");
  });

  test("前後の取得に失敗しても画像を表示し、取り直した後は同じ向きのリンクへ focus を戻す", async () => {
    const server = createImageRoutes(IMAGES);
    let offline = false;

    const { queryClient } = renderApp({
      path: `/images/${server.images()[2]?.id ?? ""}`,
      routes: {
        ...server.routes,
        "admin/images/browseNeighbors": (input) =>
          offline
            ? { error: "INTERNAL_SERVER_ERROR", defined: false }
            : server.routes["admin/images/browseNeighbors"](input),
      },
    });

    queryClient.setDefaultOptions({ queries: { retry: false } });
    const previous = await screen.findByRole("link", { name: "前の画像" });
    offline = true;
    previous.focus();
    await userEvent.keyboard("{Enter}");
    await heading("港の灯り");
    const retry = await screen.findByRole("button", { name: "もう一度試す" });
    await waitFor(() => {
      expect(document.activeElement).toBe(retry);
    });
    offline = false;
    await userEvent.keyboard("{Enter}");
    await waitFor(() => {
      expect(document.activeElement).toBe(
        screen.getByRole("link", { name: "前の画像" }),
      );
    });
    await userEvent.keyboard("{Enter}");
    await heading("夕暮れの稜線");
  }, 15_000);

  test.each(["loading", "failed", "gone", "image"] as const)(
    "画像の画面には %s のときも main が1つある",
    async (state) => {
      const server = createImageRoutes([{ title: "夕暮れの稜線" }]);
      const [image] = server.images();

      if (image === undefined) throw new Error("画像が必要です");

      if (state === "loading") {
        server.replyNext(
          "admin/images/get",
          () => Promise.withResolvers<FakeReply<"admin/images/get">>().promise,
        );
      }

      if (state === "failed") {
        server.replyNext("admin/images/get", () => ({
          error: "INTERNAL_SERVER_ERROR",
          defined: false,
        }));
      }

      const id =
        state === "gone" ? "019b0000-0000-7000-8000-0000000000ff" : image.id;

      const app = renderApp({ path: "/images/" + id, routes: server.routes });
      app.queryClient.setDefaultOptions({ queries: { retry: false } });
      const main = await screen.findByRole("main");
      const page = within(main);

      if (state === "image") {
        await page.findByRole("heading", { name: "夕暮れの稜線" });
      }

      if (state === "gone") {
        await page.findByRole("heading", {
          level: 1,
          name: "この画像はもうありません。",
        });
      }

      if (state === "failed") {
        await page.findByRole("heading", { level: 1 });
        await userEvent.click(
          page.getByRole("button", { name: "もう一度試す" }),
        );
        await heading("夕暮れの稜線");
        expect(document.activeElement).toBe(
          screen.getByRole("link", { name: "一覧へ" }),
        );
      }

      if (state === "loading") {
        expect(page.queryByRole("img")).toBeNull();
        const status = await page.findByRole("status");
        expect(
          status.contains(await page.findByText("画像を読み込んでいます。")),
        ).toBe(true);
      }

      expect(screen.getAllByRole("main")).toHaveLength(1);
    },
  );

  test("画像と前後の行き先を待ってから同じ向きに focus を戻し、端では逆側のリンクに移す", async () => {
    const { server, calls } = setUp(0);
    await heading("夕暮れの稜線");
    const back = screen.getByRole("link", { name: "一覧へ" });
    const next = await screen.findByRole("link", { name: "次の画像" });
    const get = Promise.withResolvers<FakeReply<"admin/images/get">>();

    const neighbors =
      Promise.withResolvers<FakeReply<"admin/images/browseNeighbors">>();

    server.replyNext("admin/images/get", () => get.promise);
    server.replyNext("admin/images/browseNeighbors", () => neighbors.promise);
    next.focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => {
      expect(calls.filter((call) => call === "admin/images/get")).toHaveLength(
        2,
      );
    });
    expect(screen.getByRole("link", { name: "一覧へ" })).toBe(back);
    const [first, second, last] = server.images();

    if (first === undefined || second === undefined || last === undefined) {
      throw new Error("画像が3枚必要です");
    }

    get.resolve({ output: second });
    await heading("港の灯り");
    neighbors.resolve({ output: { previous: first.id, next: last.id } });
    await waitFor(() => {
      expect(document.activeElement).toBe(
        screen.getByRole("link", { name: "次の画像" }),
      );
    });
    await userEvent.keyboard("{Enter}");
    await heading("雪の参道");
    await waitFor(() => {
      expect(document.activeElement).toBe(
        screen.getByRole("link", { name: "前の画像" }),
      );
    });
    expect(screen.getByRole("link", { name: "一覧へ" })).toBe(back);
  });

  test("履歴で移ったら、次の画像を待つ間も前の画像の削除の確認を閉じる", async () => {
    const { server, history, ids } = setUp(0);
    await userEvent.click(
      await screen.findByRole("button", { name: "画像を削除" }),
    );
    await screen.findByRole("dialog");
    server.replyNext(
      "admin/images/get",
      () => Promise.withResolvers<FakeReply<"admin/images/get">>().promise,
    );
    act(() => {
      history.push("/images/" + ids[1]);
    });
    await waitFor(() => {
      expect(screen.queryByRole("dialog") === null).toBe(true);
    });
    expect(server.images()).toHaveLength(3);
  });

  test("取得を待つ間に一覧へのリンクへ移した focus をそのまま保つ", async () => {
    const { server, calls } = setUp(0);
    await heading("夕暮れの稜線");
    const back = screen.getByRole("link", { name: "一覧へ" });
    const next = await screen.findByRole("link", { name: "次の画像" });
    const get = Promise.withResolvers<FakeReply<"admin/images/get">>();
    server.replyNext("admin/images/get", () => get.promise);
    next.focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => {
      expect(calls.filter((call) => call === "admin/images/get")).toHaveLength(
        2,
      );
    });
    back.focus();
    const second = server.images()[1];

    if (second === undefined) throw new Error("画像が2枚必要です");

    get.resolve({ output: second });
    await heading("港の灯り");
    expect(document.activeElement).toBe(back);
  });

  test("非公開の確認を取り消すと公開を保ち、確定したときだけ非公開にする", async () => {
    const { server, calls } = setUp(0);

    await heading("夕暮れの稜線");
    await userEvent.click(screen.getByRole("button", { name: "非公開にする" }));

    const dialog = await screen.findByRole("dialog", {
      name: /夕暮れの稜線.*非公開/v,
    });

    await userEvent.click(
      within(dialog).getByRole("button", { name: "キャンセル" }),
    );
    expect(calls).not.toContain("admin/images/unpublish");
    expect(server.images()[0]?.status).toBe("published");
    await userEvent.click(screen.getByRole("button", { name: "非公開にする" }));
    await userEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "非公開にする",
      }),
    );
    expect(await screen.findByText("画像を非公開にしました。")).toBeDefined();
    expect(
      within(screen.getByRole("complementary")).getByText("非公開"),
    ).toBeDefined();
    expect(screen.getByRole("button", { name: "公開する" })).toBeDefined();
    expect(server.images()[0]?.status).toBe("unpublished");
  });

  test("読み込んだ最後の画像を削除すると、一覧に戻って削除を知らせ、続きを読める", async () => {
    const server = createImageRoutes(IMAGES);

    const { history } = renderApp({
      path: "/images",
      routes: {
        ...server.routes,
        "admin/images/list": (input) =>
          server.routes["admin/images/list"]({ ...input, limit: 1 }),
      },
    });

    await userEvent.click(
      await screen.findByRole("link", { name: /夕暮れの稜線/v }),
    );

    await heading("夕暮れの稜線");
    await userEvent.click(screen.getByRole("button", { name: "画像を削除" }));

    const dialog = await screen.findByRole("dialog", {
      name: "「夕暮れの稜線」を削除しますか?",
      description: /削除した画像は元に戻せません/v,
    });

    await userEvent.click(within(dialog).getByRole("button", { name: "削除" }));
    expect(
      await screen.findByText("「夕暮れの稜線」を削除しました。"),
    ).toBeDefined();
    await waitFor(() => {
      expect(history.location.pathname).toBe("/images");
    });
    expect(server.images()).toHaveLength(2);
    expect(
      screen.queryByRole("heading", { name: "画像はまだありません" }),
    ).toBeNull();
    await userEvent.click(
      await screen.findByRole("button", { name: "さらに読み込む" }),
    );
    await screen.findByRole("link", { name: /港の灯り/v });
  });

  test("ほかの画面で削除済みの画像を削除すると、削除の確認を閉じて一覧にも反映する", async () => {
    const { server, ids } = setUp("/images");
    const id = ids[0] ?? "";
    await userEvent.click(
      await screen.findByRole("link", { name: /夕暮れの稜線/v }),
    );
    await heading("夕暮れの稜線");
    await userEvent.click(screen.getByRole("button", { name: "画像を削除" }));
    const dialog = await screen.findByRole("dialog");
    server.routes["admin/images/delete"]({ id });
    await userEvent.click(within(dialog).getByRole("button", { name: "削除" }));
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "編集" })).toBeNull();
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    await userEvent.click(screen.getByRole("link", { name: "一覧へ" }));
    await screen.findByRole("link", { name: /港の灯り/v });
    expect(screen.queryByRole("link", { name: /夕暮れの稜線/v })).toBeNull();
  });

  test("無い画像を開くと、もう無いことを知らせる", async () => {
    setUp("/images/019b0000-0000-7000-8000-0000000000ff");

    expect(await screen.findByText("この画像はもうありません。")).toBeDefined();
    expect(screen.getByRole("link", { name: "一覧へ" })).toBeDefined();
  });
});
