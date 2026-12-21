import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, spyOn, test } from "bun:test";
import type { ReactNode } from "react";

import * as cards from "../draft-card";
import { DraftShelf } from "../draft-shelf";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import {
  type DraftSummary,
  loadArticles,
  loadDrafts,
} from "@/features/articles/queries/articles-query";
import {
  ARTICLES_QUERY_KEY,
  DRAFTS_QUERY_KEY,
} from "@/queries/article-list-keys";
import type { FakeReply, FakeRoutes } from "@/testing/create-fake-api";
import { createTestApp } from "@/testing/create-test-app";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { failedReply } from "@/testing/fake-routes/fake-replies";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

const NOTES = { id: "019c0000-0000-7000-8000-0000000000a1", name: "手記" };
const FILM = { id: "019c0000-0000-7000-8000-0000000000a2", name: "フィルム" };
const PINNED: ReadonlySet<string> = new Set([NOTES.id]);

const createServer = () =>
  createArticleRoutes({
    articles: [
      {
        title: "二台のカメラ",
        datetime: "2026-12-03T01:24:00Z",
        opening: "結局、1台に戻した。",
        tags: [NOTES, FILM],
      },
      { title: "冬至の夜", datetime: "2026-12-02T01:24:00Z" },
      { title: "朝の散歩", datetime: "2026-12-01T01:24:00Z" },
      {
        title: "初雪",
        datetime: "2026-11-28T07:30:00Z",
        status: "published",
      },
    ],
    pinned: [NOTES.id],
  });

const noop = () => undefined;
const hrefOf = (id: string) => `/articles/${id}`;

type ShelfProps = {
  /** 固定タグの ID の集合。 */
  pinnedTagIds?: ReadonlySet<string>;
};

const Shelf = ({ pinnedTagIds = PINNED }: ShelfProps): ReactNode => {
  const { api } = useAppContext();

  const drafts = useApiQuery({
    key: DRAFTS_QUERY_KEY,
    load: () => loadDrafts(api),
  });

  const articles = useApiQuery({
    key: ARTICLES_QUERY_KEY,
    load: () => loadArticles(api),
  });

  return (
    <>
      {drafts._tag === "Loaded" && (
        <DraftShelf
          drafts={drafts.data.drafts}
          hrefOf={hrefOf}
          pinnedTagIds={pinnedTagIds}
          onDelete={noop}
        />
      )}
      <ul aria-label="記事">
        {articles._tag === "Loaded" &&
          articles.data.articles.map(({ id, title }) => (
            <li key={id}>{title}</li>
          ))}
      </ul>
    </>
  );
};

const setUp = async (routes: FakeRoutes) => {
  const app = createTestApp({ path: "/", routes });
  await app.router.load();

  return { calls: app.calls, wrapper: withAppProviders(app) };
};

const save = async (title: string) => {
  await userEvent.click(
    await screen.findByRole("button", { name: `「${title}」の操作` }),
  );
  await userEvent.click(
    screen.getByRole("menuitem", { name: "非公開として保存" }),
  );
};

const articleTitles = () =>
  within(screen.getByRole("list", { name: "記事" }))
    .queryAllByRole("listitem")
    .map((item) => item.textContent);

const articleCalls = (calls: readonly string[]) =>
  calls.filter((path) => path.startsWith("admin/articles")).toSorted();

const draft = (id: string, title: string): DraftSummary => ({
  id,
  title,
  opening: "The first lines.",
  updatedAt: "2026-12-03T01:24:00Z",
  cover: null,
  tags: [],
});

const STATIC_DRAFTS = [
  draft("d1", "Two cameras"),
  draft("d2", "Winter"),
  draft("d3", "Night walk"),
];

describe("DraftShelf", () => {
  test("カードには固定タグだけを出し、普通のタグは出さない", async () => {
    render(<Shelf />, await setUp(createServer().routes));

    await screen.findByRole("link", { name: "二台のカメラ" });

    expect(screen.getByText("手記")).toBeDefined();
    expect(screen.queryByText("フィルム")).toBeNull();
  });

  test("タイトルの無い下書きは、無題として出す", async () => {
    const { routes } = createArticleRoutes({
      articles: [{ title: null, datetime: "2026-12-03T01:24:00Z" }],
    });

    render(<Shelf />, await setUp(routes));

    expect(await screen.findByRole("link", { name: "無題" })).toBeDefined();
    expect(
      screen.getByRole("button", { name: "「無題」の操作" }),
    ).toBeDefined();
  });

  test("メニューから非公開として保存すると、下書きを棚から外して記事の一覧に移し、知らせる", async () => {
    const { routes } = createServer();
    const { calls, wrapper } = await setUp(routes);

    render(<Shelf />, { wrapper });
    await save("二台のカメラ");

    await screen.findByText("「二台のカメラ」を非公開として保存しました。");

    expect(screen.queryByRole("link", { name: "二台のカメラ" })).toBeNull();
    expect(articleTitles()).toEqual(["二台のカメラ", "初雪"]);
    expect(articleCalls(calls)).toEqual([
      "admin/articles/drafts",
      "admin/articles/list",
      "admin/articles/list",
      "admin/articles/unpublish",
    ]);
  });

  test("もう無い下書きを保存しようとしたら知らせ、棚だけを読み込み直す", async () => {
    const server = createServer();
    let gone = false;

    const routes = {
      ...server.routes,
      "admin/articles/unpublish": (): FakeReply<"admin/articles/unpublish"> => {
        gone = true;

        return { error: "NOT_FOUND" };
      },
      "admin/articles/drafts": () => {
        const { output } = server.routes["admin/articles/drafts"]();

        return {
          output: {
            drafts: output.drafts.filter(
              ({ title }) => !gone || title !== "二台のカメラ",
            ),
          },
        };
      },
    } satisfies FakeRoutes;

    const { calls, wrapper } = await setUp(routes);

    render(<Shelf />, { wrapper });
    await save("二台のカメラ");

    await screen.findByText(
      "「二台のカメラ」はもうありません。一覧を読み込み直しました。",
    );

    expect(screen.queryByRole("link", { name: "二台のカメラ" })).toBeNull();
    expect(articleCalls(calls)).toEqual([
      "admin/articles/drafts",
      "admin/articles/drafts",
      "admin/articles/list",
      "admin/articles/unpublish",
    ]);
  });

  test("保存に失敗したあと送り直して成功したら、前の失敗の知らせを閉じて成功だけを知らせる", async () => {
    const { routes } = createServer();
    let fail = true;

    render(
      <Shelf />,
      await setUp({
        ...routes,
        "admin/articles/unpublish": (input) => {
          if (fail) {
            fail = false;

            return failedReply();
          }

          return routes["admin/articles/unpublish"](input);
        },
      }),
    );
    await save("二台のカメラ");

    await screen.findByText(
      "「二台のカメラ」を非公開として保存できませんでした。もう一度試してください。",
    );

    expect(screen.getByRole("link", { name: "二台のカメラ" })).toBeDefined();
    expect(articleTitles()).toEqual(["初雪"]);

    await save("二台のカメラ");

    await screen.findByText("「二台のカメラ」を非公開として保存しました。");

    expect(
      screen.queryByText(
        "「二台のカメラ」を非公開として保存できませんでした。もう一度試してください。",
      ),
    ).toBeNull();
    expect(screen.queryByRole("link", { name: "二台のカメラ" })).toBeNull();
  });

  test("カードに focus があるまま非公開として保存すると、次のカード(末尾なら前)のリンクへ focus を移す", async () => {
    render(<Shelf />, await setUp(createServer().routes));

    await save("冬至の夜");
    await screen.findByText("「冬至の夜」を非公開として保存しました。");

    expect(
      document.activeElement === screen.getByRole("link", { name: "朝の散歩" }),
    ).toBe(true);

    await save("朝の散歩");
    await screen.findByText("「朝の散歩」を非公開として保存しました。");

    expect(
      document.activeElement ===
        screen.getByRole("link", { name: "二台のカメラ" }),
    ).toBe(true);
  });

  test("保存の途中で別の場所へ focus を移していたら、完了しても focus を奪わない", async () => {
    const { routes } = createServer();
    const sent = Promise.withResolvers<undefined>();

    render(
      <Shelf />,
      await setUp({
        ...routes,
        "admin/articles/unpublish": async (input) => {
          await sent.promise;

          return routes["admin/articles/unpublish"](input);
        },
      }),
    );

    await save("冬至の夜");
    await screen.findByRole("progressbar", { name: "処理中" });

    const firstLink = screen.getByRole("link", { name: "二台のカメラ" });

    act(() => {
      firstLink.focus();
    });

    sent.resolve(undefined);
    await screen.findByText("「冬至の夜」を非公開として保存しました。");

    expect(document.activeElement === firstLink).toBe(true);
  });

  test("並び順の補足は、下書きが2つ以上のときだけ出す", async () => {
    const { wrapper } = await setUp(createServer().routes);

    const { rerender } = render(
      <DraftShelf
        drafts={STATIC_DRAFTS.slice(0, 1)}
        hrefOf={hrefOf}
        pinnedTagIds={PINNED}
        onDelete={noop}
      />,
      { wrapper },
    );

    expect(screen.queryByText("最後に編集した順")).toBeNull();

    rerender(
      <DraftShelf
        drafts={STATIC_DRAFTS}
        hrefOf={hrefOf}
        pinnedTagIds={PINNED}
        onDelete={noop}
      />,
    );

    expect(screen.getByText("最後に編集した順")).toBeDefined();
  });

  test("Tab で、タイトルのリンクの次にカードのメニューへ移る", async () => {
    render(<Shelf />, await setUp(createServer().routes));

    const link = await screen.findByRole("link", { name: "二台のカメラ" });

    act(() => {
      link.focus();
    });
    await userEvent.tab();

    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "「二台のカメラ」の操作" }),
    );
  });

  test("カードのメニューを開いても、親が同じ下書きと同じ固定タグの集合を渡して再レンダリングしても、カードを再レンダリングしない", async () => {
    using card = spyOn(cards.DraftCard, "type");
    const { wrapper } = await setUp(createServer().routes);

    const { rerender } = render(<Shelf />, { wrapper });
    await screen.findByRole("link", { name: "二台のカメラ" });
    const calls = card.mock.calls.length;

    await userEvent.click(
      screen.getByRole("button", { name: "「冬至の夜」の操作" }),
    );
    await screen.findByRole("menu");
    await userEvent.keyboard("{Escape}");
    rerender(<Shelf pinnedTagIds={PINNED} />);

    expect(card.mock.calls.length).toBe(calls);
  });

  test("1枚の保存を送っている間も、送り終えて棚を更新した後も、外した下書きの前と後ろに残るカードを再レンダリングしない", async () => {
    using card = spyOn(cards.DraftCard, "type");
    const { routes } = createServer();
    const sent = Promise.withResolvers<undefined>();

    const { wrapper } = await setUp({
      ...routes,
      "admin/articles/unpublish": async (input) => {
        await sent.promise;

        return routes["admin/articles/unpublish"](input);
      },
    });

    render(<Shelf />, { wrapper });
    await screen.findByRole("link", { name: "冬至の夜" });

    const rendered = (titles: readonly string[]) =>
      card.mock.calls.filter(([props]) =>
        titles.includes(props.draft.title ?? ""),
      ).length;

    const others = rendered(["二台のカメラ", "朝の散歩"]);

    await save("冬至の夜");
    await screen.findByRole("progressbar", { name: "処理中" });

    expect(rendered(["二台のカメラ", "朝の散歩"])).toBe(others);

    sent.resolve(undefined);
    await screen.findByText("「冬至の夜」を非公開として保存しました。");

    expect(screen.queryByRole("link", { name: "冬至の夜" })).toBeNull();
    expect(rendered(["二台のカメラ", "朝の散歩"])).toBe(others);
  });

  test("下書きが減っても、残るカードを再レンダリングしない", async () => {
    using card = spyOn(cards.DraftCard, "type");
    const { wrapper } = await setUp(createServer().routes);

    const { rerender } = render(
      <DraftShelf
        drafts={STATIC_DRAFTS}
        hrefOf={hrefOf}
        pinnedTagIds={PINNED}
        onDelete={noop}
      />,
      { wrapper },
    );

    const calls = card.mock.calls.length;

    rerender(
      <DraftShelf
        drafts={STATIC_DRAFTS.slice(0, 2)}
        hrefOf={hrefOf}
        pinnedTagIds={PINNED}
        onDelete={noop}
      />,
    );

    expect(screen.queryByRole("link", { name: "Night walk" })).toBeNull();
    expect(card.mock.calls.length).toBe(calls);
  });
});
