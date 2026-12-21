import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, mock, spyOn, test } from "bun:test";
import type { ReactNode } from "react";

import { ArticleList } from "../article-list";
import * as rows from "../row/article-row";
import * as sections from "../year-section";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import {
  type ArticleSummary,
  loadArticles,
} from "@/features/articles/queries/articles-query";
import { ARTICLES_QUERY_KEY } from "@/queries/article-list-keys";
import type { FakeReply, FakeRoutes } from "@/testing/create-fake-api";
import { createTestApp } from "@/testing/create-test-app";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { failedReply } from "@/testing/fake-routes/fake-replies";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

const NOTES = { id: "019c0000-0000-7000-8000-0000000000a1", name: "手記" };
const FILM = { id: "019c0000-0000-7000-8000-0000000000a2", name: "フィルム" };
const PINNED: ReadonlySet<string> = new Set([NOTES.id]);

const hrefOf = (id: string) => `/articles/${id}`;
const noop = () => undefined;

const article = (
  title: string,
  values: Partial<ArticleSummary>,
): ArticleSummary => ({
  id: title,
  slug: title,
  title,
  datetime: "2026-06-01T12:00:00Z",
  coverImageId: null,
  summary: null,
  tags: [NOTES],
  status: "published",
  publishedAt: values.datetime ?? "2026-06-01T12:00:00Z",
  createdAt: "2026-06-01T12:00:00Z",
  updatedAt: "2026-06-01T12:00:00Z",
  cover: null,
  ...values,
});

const winter = article("冬至の夜", {
  datetime: "2026-12-21T12:00:00Z",
  tags: [NOTES, FILM],
});

const idea = article("書きかけの案", {
  datetime: "2026-11-01T12:00:00Z",
  publishedAt: null,
  status: "unpublished",
  tags: [FILM],
});

const spring = article("春の川", {
  datetime: "2025-03-01T12:00:00Z",
  publishedAt: "2026-01-10T12:00:00Z",
});

type StaticProps = {
  /** 並べる記事。 */
  articles?: readonly ArticleSummary[];
  /** 並び順。 */
  order?: "written" | "published";
  /** 条件で記事を絞り込んでいるか。 */
  filtered?: boolean;
  /** すべての記事を出す操作。 */
  onShowAll?: () => void;
};

const STATIC_ARTICLES = [winter, idea, spring];

const StaticList = ({
  articles = STATIC_ARTICLES,
  order = "written",
  filtered = false,
  onShowAll = noop,
}: StaticProps): ReactNode => (
  <ArticleList
    articles={articles}
    filtered={filtered}
    hrefOf={hrefOf}
    order={order}
    pinnedTagIds={PINNED}
    onDelete={noop}
    onShowAll={onShowAll}
  />
);

const groups = () =>
  screen.getAllByRole("region").map((region) => ({
    name: within(region).getByRole("heading").textContent,
    titles: within(region)
      .getAllByRole("link")
      .map((link) => link.textContent),
  }));

const rowOf = (title: string): HTMLElement => {
  const row = screen
    .getAllByRole("listitem")
    .find((item) => within(item).queryByRole("link", { name: title }));

  if (row === undefined) throw new Error(`「${title}」の行が無い`);

  return row;
};

const hasText = (title: string, text: string): boolean =>
  within(rowOf(title)).queryByText(text) !== null;

const createServer = () =>
  createArticleRoutes({
    articles: [
      {
        title: "冬至の夜",
        datetime: "2026-12-21T12:00:00Z",
        status: "published",
        tags: [NOTES],
      },
      {
        title: "書きかけの案",
        datetime: "2026-11-01T12:00:00Z",
        status: "unpublished",
      },
      {
        title: "春の川",
        datetime: "2025-03-01T12:00:00Z",
        status: "published",
      },
      { title: "朝の散歩", datetime: "2026-10-01T12:00:00Z" },
    ],
    pinned: [NOTES.id],
  });

type ListProps = {
  /** 固定タグの ID の集合。 */
  pinnedTagIds?: ReadonlySet<string>;
  /** 並び順。 */
  order?: "written" | "published";
};

const List = ({
  pinnedTagIds = PINNED,
  order = "written",
}: ListProps): ReactNode => {
  const { api } = useAppContext();

  const articles = useApiQuery({
    key: ARTICLES_QUERY_KEY,
    load: () => loadArticles(api),
  });

  return (
    articles._tag === "Loaded" && (
      <ArticleList
        articles={articles.data.articles}
        filtered={false}
        hrefOf={hrefOf}
        order={order}
        pinnedTagIds={pinnedTagIds}
        onDelete={noop}
        onShowAll={noop}
      />
    )
  );
};

const setUp = async (routes: FakeRoutes) => {
  const app = createTestApp({ path: "/", routes });
  await app.router.load();

  return { calls: app.calls, wrapper: withAppProviders(app) };
};

const choose = async (title: string, action: string) => {
  await userEvent.click(
    await screen.findByRole("button", { name: `「${title}」の操作` }),
  );
  await userEvent.click(screen.getByRole("menuitem", { name: action }));
};

const articleCalls = (calls: readonly string[]) =>
  calls.filter((path) => path.startsWith("admin/articles")).toSorted();

// ---------------------------------------------
// 表示と操作のテスト
// ---------------------------------------------

describe("ArticleList", () => {
  test("執筆順では、記事の日時の年ごとに見出しを分け、行に記事の日付を出す", async () => {
    render(<StaticList />, await setUp(createServer().routes));

    expect(groups()).toEqual([
      { name: "2026年", titles: ["冬至の夜", "書きかけの案"] },
      { name: "2025年", titles: ["春の川"] },
    ]);
    expect(hasText("春の川", "3月1日")).toBe(true);
    expect(hasText("書きかけの案", "11月1日")).toBe(true);
  });

  test("公開順では、公開した日時の年で見出しを分けて行に公開した日付を出し、公開したことのない記事は日付を出さずに最後の見出しにまとめる", async () => {
    render(
      <StaticList articles={[winter, spring, idea]} order="published" />,
      await setUp(createServer().routes),
    );

    expect(groups()).toEqual([
      { name: "2026年", titles: ["冬至の夜", "春の川"] },
      { name: "公開したことのない記事", titles: ["書きかけの案"] },
    ]);
    expect(hasText("春の川", "1月10日")).toBe(true);
    expect(hasText("春の川", "3月1日")).toBe(false);
    expect(hasText("書きかけの案", "11月1日")).toBe(false);
    expect(
      screen.getByRole("link", { name: "書きかけの案" }).getAttribute("href"),
    ).toBe("/articles/書きかけの案");
  });

  test("行には、固定タグと普通のタグを分けて出し、固定タグが無ければそう出す", async () => {
    render(<StaticList />, await setUp(createServer().routes));

    expect(hasText("冬至の夜", "手記")).toBe(true);
    expect(hasText("冬至の夜", "フィルム")).toBe(true);
    expect(hasText("冬至の夜", "固定タグなし")).toBe(false);
    expect(hasText("書きかけの案", "固定タグなし")).toBe(true);
  });

  test("記事がまだ1件も無いときは、そう出し、すべての記事を出す操作は出さない", async () => {
    render(<StaticList articles={[]} />, await setUp(createServer().routes));

    expect(screen.getByText("まだ記事がありません")).toBeDefined();
    expect(screen.queryByRole("button")).toBeNull();
  });

  test("絞り込んで記事が無くなったときは、すべての記事を出す操作を出す", async () => {
    const showAll = mock(noop);

    render(
      <StaticList articles={[]} filtered onShowAll={showAll} />,
      await setUp(createServer().routes),
    );

    expect(screen.getByText("条件に合う記事がありません")).toBeDefined();

    await userEvent.click(
      screen.getByRole("button", { name: "すべての記事を表示" }),
    );

    expect(showAll).toHaveBeenCalledTimes(1);
  });

  test("公開中の記事は非公開に、非公開の記事は公開に、メニューから切り替えて知らせる", async () => {
    const { calls, wrapper } = await setUp(createServer().routes);

    render(<List />, { wrapper });
    await choose("冬至の夜", "非公開にする");
    await screen.findByText("「冬至の夜」を非公開にしました。");

    expect(hasText("冬至の夜", "非公開")).toBe(true);

    await choose("書きかけの案", "公開する");
    await screen.findByText("「書きかけの案」を公開しました。");

    expect(hasText("書きかけの案", "非公開")).toBe(false);
    expect(articleCalls(calls)).toEqual([
      "admin/articles/list",
      "admin/articles/publish",
      "admin/articles/unpublish",
    ]);
  });

  test("もう無い記事を切り替えようとしたら知らせ、一覧を読み込み直す", async () => {
    const server = createServer();
    let gone = false;

    const routes = {
      ...server.routes,
      "admin/articles/publish": (): FakeReply<"admin/articles/publish"> => {
        gone = true;

        return { error: "NOT_FOUND" };
      },
      "admin/articles/list": () => {
        const { output } = server.routes["admin/articles/list"]();

        return {
          output: {
            articles: output.articles.filter(
              ({ title }) => !gone || title !== "書きかけの案",
            ),
          },
        };
      },
    } satisfies FakeRoutes;

    const { calls, wrapper } = await setUp(routes);

    render(<List />, { wrapper });
    await choose("書きかけの案", "公開する");

    await screen.findByText(
      "「書きかけの案」はもうありません。一覧を読み込み直しました。",
    );

    expect(screen.queryByRole("link", { name: "書きかけの案" })).toBeNull();
    await waitFor(() => {
      expect(
        document.activeElement === screen.getByRole("link", { name: "春の川" }),
      ).toBe(true);
    });
    expect(articleCalls(calls)).toEqual([
      "admin/articles/list",
      "admin/articles/list",
      "admin/articles/publish",
    ]);
  });

  test("切り替えに失敗したあと送り直して成功したら、前の失敗の知らせを閉じて成功だけを知らせる", async () => {
    const { routes } = createServer();
    let fail = true;

    render(
      <List />,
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
    await choose("冬至の夜", "非公開にする");

    await screen.findByText(
      "「冬至の夜」の公開状態を変えられませんでした。もう一度試してください。",
    );

    expect(hasText("冬至の夜", "非公開")).toBe(false);

    await choose("冬至の夜", "非公開にする");

    await screen.findByText("「冬至の夜」を非公開にしました。");

    expect(
      screen.queryByText(
        "「冬至の夜」の公開状態を変えられませんでした。もう一度試してください。",
      ),
    ).toBeNull();
    expect(hasText("冬至の夜", "非公開")).toBe(true);
  });

  test("公開順で公開したことのない記事を公開したら、年のまとまりを移ってもその記事のリンクに focus を戻す", async () => {
    const { wrapper } = await setUp(createServer().routes);

    render(<List order="published" />, { wrapper });
    await choose("書きかけの案", "公開する");
    await screen.findByText("「書きかけの案」を公開しました。");

    await waitFor(() => {
      expect(
        document.activeElement ===
          screen.getByRole("link", { name: "書きかけの案" }),
      ).toBe(true);
    });
  });

  // ---------------------------------------------
  // 再レンダリングの期待
  // ---------------------------------------------

  test("行のメニューを開いても、親が同じ記事と同じ固定タグの集合を渡して再レンダリングしても、行と年のまとまりを再レンダリングしない", async () => {
    using row = spyOn(rows.ArticleRow, "type");
    using section = spyOn(sections, "YearSection");
    const { wrapper } = await setUp(createServer().routes);

    const { rerender } = render(<List />, { wrapper });
    await screen.findByRole("link", { name: "冬至の夜" });
    const rowCalls = row.mock.calls.length;
    const sectionCalls = section.mock.calls.length;

    await userEvent.click(
      screen.getByRole("button", { name: "「冬至の夜」の操作" }),
    );
    await screen.findByRole("menu");
    await userEvent.keyboard("{Escape}");
    rerender(<List pinnedTagIds={PINNED} />);

    expect(row.mock.calls.length).toBe(rowCalls);
    expect(section.mock.calls.length).toBe(sectionCalls);
  });

  test("1行の切り替えを送っている間も、送り終えて一覧を更新した後も、ほかの行を再レンダリングしない", async () => {
    using row = spyOn(rows.ArticleRow, "type");
    const { routes } = createServer();
    const sent = Promise.withResolvers<undefined>();

    const { wrapper } = await setUp({
      ...routes,
      "admin/articles/publish": async (input) => {
        await sent.promise;

        return routes["admin/articles/publish"](input);
      },
    });

    render(<List />, { wrapper });
    await screen.findByRole("link", { name: "書きかけの案" });

    const others = () =>
      row.mock.calls.filter(([props]) => props.article.title !== "書きかけの案")
        .length;

    const calls = others();

    await choose("書きかけの案", "公開する");
    await screen.findByRole("progressbar", { name: "処理中" });

    expect(others()).toBe(calls);

    sent.resolve(undefined);
    await screen.findByText("「書きかけの案」を公開しました。");

    expect(hasText("書きかけの案", "非公開")).toBe(false);
    expect(others()).toBe(calls);
  });

  test("絞り込みで記事が減っても、残る行を再レンダリングしない", async () => {
    using row = spyOn(rows.ArticleRow, "type");

    const { rerender } = render(
      <StaticList />,
      await setUp(createServer().routes),
    );

    const calls = row.mock.calls.length;

    rerender(<StaticList articles={[winter, spring]} />);

    expect(screen.queryByRole("link", { name: "書きかけの案" })).toBeNull();
    expect(row.mock.calls.length).toBe(calls);
  });
});
