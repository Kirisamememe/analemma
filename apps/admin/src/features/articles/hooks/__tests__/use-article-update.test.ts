import {
  act,
  cleanup,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";

import { useArticleUpdate } from "../use-article-update";

import type { UpdateOutcome } from "@/features/articles/saving/create-article-session";
import { createTestApp } from "@/testing/create-test-app";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

const setUp = async (
  send: () => Promise<UpdateOutcome>,
  isUncommitted = false,
) => {
  const app = createTestApp({ path: "/", routes: {} });

  await app.router.load();

  const refused: Readonly<Record<string, string>>[] = [];
  const cleared = { count: 0 };

  const { result } = renderHook(
    () =>
      useArticleUpdate({
        session: { update: send },
        problems: {
          replace: (errors) => {
            refused.push(errors);
          },
          clearAll: () => {
            cleared.count += 1;
          },
        },
        uncommittedInputs: { hasAny: () => isUncommitted },
        onRefused: () => {
          refused.push({ opened: "記事情報" });
        },
      }),
    { wrapper: withAppProviders(app) },
  );

  const update = (): void => {
    act(() => {
      result.current.update();
    });
  };

  return { result, refused, cleared, update };
};

describe("useArticleUpdate", () => {
  test("送っている間は送信中にし、書けたら Toast で知らせる", async () => {
    const sending = Promise.withResolvers<UpdateOutcome>();
    const { result, refused, update } = await setUp(() => sending.promise);

    update();

    await waitFor(() => {
      expect(result.current.isPending).toBe(true);
    });

    sending.resolve({ _tag: "Saved", updatedAt: "2026-12-08T00:00:00.000Z" });

    await screen.findByText("記事を更新しました");
    expect(result.current.isPending).toBe(false);
    expect(refused).toEqual([]);
  });

  test("欄のエラーで止まったら、欄ごとにエラーを出して `onRefused` を呼び、送り直すときに前のエラーを消す", async () => {
    const outcomes: UpdateOutcome[] = [
      { _tag: "Incomplete", fields: ["title", "datetime"] },
      { _tag: "SlugTaken" },
    ];

    const { refused, cleared, update } = await setUp(() =>
      Promise.resolve(outcomes.shift() ?? { _tag: "Skipped" }),
    );

    update();

    await waitFor(() => {
      expect(refused).toEqual([
        {
          title: "タイトルを入力してください",
          datetime: "日時を入力してください",
        },
        { opened: "記事情報" },
      ]);
    });

    update();

    await waitFor(() => {
      expect(refused[2]).toEqual({
        slug: "この slug は、ほかの記事ですでに使われています",
      });
    });
    expect(cleared.count).toBe(2);
  });

  test("日時が入力の途中なら、送らずに、記事情報の欄を開くよう知らせる", async () => {
    const sent = { count: 0 };

    const { result, refused, update } = await setUp(() => {
      sent.count += 1;

      return Promise.resolve({ _tag: "Skipped" });
    }, true);

    update();

    expect(refused).toEqual([{ opened: "記事情報" }]);
    expect(result.current.isPending).toBe(false);
    expect(sent.count).toBe(0);
  });

  test("古い内容で断られたときは、何も知らせない", async () => {
    const { result, refused, update } = await setUp(() =>
      Promise.resolve({ _tag: "Stale" }),
    );

    update();

    await waitFor(() => {
      expect(result.current.isPending).toBe(false);
    });
    expect(refused).toEqual([]);
    expect(screen.queryByText("記事を更新しました")).toBeNull();
  });

  test("送れなかったら Toast で知らせ、送り直すと消す", async () => {
    const outcomes = [
      Promise.reject<UpdateOutcome>(new Error("通信が切れた")),
      Promise.withResolvers<UpdateOutcome>().promise,
    ];

    const { update } = await setUp(
      () => outcomes.shift() ?? Promise.resolve({ _tag: "Skipped" }),
    );

    update();

    const failure = "記事を更新できませんでした。もう一度試してください。";

    await screen.findByText(failure);

    update();

    await waitFor(() => {
      expect(screen.queryByText(failure)).toBeNull();
    });
  });
});
