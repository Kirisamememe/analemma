import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test } from "bun:test";

import { imageQueryKey } from "@/queries/image-query";
import type { FakeReply } from "@/testing/create-fake-api";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { renderApp } from "@/testing/render-app";
import { SAMPLE_IMAGES } from "@/testing/sample-images";

afterEach(cleanup);

const open = () => {
  const server = createImageRoutes(SAMPLE_IMAGES);
  const [first, second] = server.images();

  if (first === undefined || second === undefined) {
    throw new Error("画像が2枚必要です");
  }

  const app = renderApp({ path: "/images/" + first.id, routes: server.routes });

  return { server, first, second, ...app };
};

describe("前後の画像に切り替えるときの表示", () => {
  test("次の画像を読み込むまで元の画像と情報を保ち、読み終えた img をそのまま表示する", async () => {
    const { first, second, history } = open();
    const panel = await screen.findByRole("complementary");
    const old = screen.getByRole("img", { name: first.alt ?? "" });
    fireEvent.load(old);
    const title = within(panel).getByRole("heading", { level: 1 }).textContent;
    const forward = await screen.findByRole("link", { name: "次の画像" });
    forward.focus();
    await userEvent.keyboard("{Enter}");

    const next = await screen.findByAltText(
      second.alt ?? second.title ?? "無題の画像",
    );

    expect(screen.getByRole("img", { name: first.alt ?? "" })).toBeDefined();
    expect(within(panel).getByRole("heading", { level: 1 }).textContent).toBe(
      title,
    );
    expect(screen.getByRole("link", { name: "次の画像" })).toBe(forward);
    expect(forward.getAttribute("aria-disabled")).toBe("true");
    expect(forward.hasAttribute("href")).toBe(false);
    await userEvent.keyboard("{Enter}");
    await userEvent.click(forward);
    expect(history.location.pathname).toBe("/images/" + second.id);
    panel.scrollTop = 120;

    fireEvent.load(next);
    expect(screen.getByRole("img", { name: "無題の画像" })).toBe(next);
    expect(screen.getByRole("complementary")).toBe(panel);
    expect(within(panel).getByRole("heading", { level: 1 }).textContent).toBe(
      "無題の画像",
    );
    expect(panel.scrollTop).toBe(0);
    expect(document.activeElement).toBe(forward);
    expect(forward.getAttribute("aria-disabled")).toBeNull();
  });

  test("15分を過ぎて履歴で戻った画像を読み直すまでは、以前の表示から公開状態を変更できない", async () => {
    const { server, first, second, history, queryClient } = open();
    await screen.findByRole("heading", { name: first.title ?? "" });
    act(() => {
      history.push("/images/" + second.id);
    });
    await screen.findByAltText(second.alt ?? second.title ?? "無題の画像");
    queryClient.removeQueries({ queryKey: imageQueryKey(first.id) });
    const response = Promise.withResolvers<FakeReply<"admin/images/get">>();
    server.replyNext("admin/images/get", () => response.promise);
    act(() => {
      history.back();
    });
    await waitFor(() => {
      expect(
        queryClient.getQueryState(imageQueryKey(first.id))?.fetchStatus,
      ).toBe("fetching");
    });
    expect(
      screen.getByText("画像情報を読み込んでいます", {
        selector: "span:not(.sr-only)",
      }),
    ).toBeDefined();
    expect(
      screen
        .getByRole("link", { name: "次の画像" })
        .getAttribute("aria-disabled"),
    ).toBe("true");
    await userEvent.click(screen.getByRole("button", { name: "非公開にする" }));
    expect(screen.queryByRole("dialog") === null).toBe(true);
    response.resolve({ output: first });
    await waitFor(() => {
      expect(queryClient.getQueryState(imageQueryKey(first.id))?.status).toBe(
        "success",
      );
    });
    await userEvent.click(screen.getByRole("button", { name: "非公開にする" }));
    expect(await screen.findByRole("dialog")).toBeDefined();
  });

  test("15分以内に履歴で戻った画像は、取得済みの情報をすぐに出し、裏で取り直した内容に替える", async () => {
    const { server, first, second, history } = open();
    await screen.findByRole("heading", { name: first.title ?? "" });
    act(() => {
      history.push("/images/" + second.id);
    });
    await screen.findByAltText(second.alt ?? second.title ?? "無題の画像");
    const response = Promise.withResolvers<FakeReply<"admin/images/get">>();
    server.replyNext("admin/images/get", () => response.promise);
    act(() => {
      history.back();
    });
    await screen.findByAltText(first.alt ?? "");
    expect(
      screen.queryByText("画像情報を読み込んでいます", {
        selector: "span:not(.sr-only)",
      }),
    ).toBeNull();
    response.resolve({ output: { ...first, title: "取り直したタイトル" } });
    await screen.findByRole("heading", { name: "取り直したタイトル" });
  });

  test("編集している画像を取り直せなくても入力が残り、変更を破棄して別の画像に移ると Dialog を閉じる", async () => {
    const { server, first, second, queryClient, history } = open();
    queryClient.setQueryDefaults(imageQueryKey(first.id), { retry: false });
    await userEvent.click(await screen.findByRole("button", { name: "編集" }));
    const dialog = await screen.findByRole("dialog");
    const input = within(dialog).getByRole("textbox", { name: "タイトル" });
    await userEvent.clear(input);
    await userEvent.type(input, "入力の途中");
    server.replyNext("admin/images/get", () => ({
      error: "INTERNAL_SERVER_ERROR",
      defined: false,
    }));
    await act(async () => {
      await queryClient.invalidateQueries({
        queryKey: imageQueryKey(first.id),
      });
    });
    expect(queryClient.getQueryState(imageQueryKey(first.id))?.status).toBe(
      "error",
    );
    expect(
      within(screen.getByRole("dialog")).getByRole<HTMLInputElement>(
        "textbox",
        {
          name: "タイトル",
        },
      ).value,
    ).toBe("入力の途中");

    act(() => {
      history.push("/images/" + second.id);
    });

    const confirm = await screen.findByRole("dialog", {
      name: "保存していない変更があります",
    });

    await userEvent.click(
      within(confirm).getByRole("button", { name: "変更を破棄" }),
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    expect(server.images()[0]?.title).toBe(first.title);
  });
});
