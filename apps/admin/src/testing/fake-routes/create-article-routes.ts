import type { TagSeed } from "./create-tag-routes";

import type {
  FakeInput,
  FakeOutput,
  FakeReply,
  FakeRoutes,
} from "@/testing/create-fake-api";

type ListItem = FakeOutput<"admin/articles/list">["articles"][number];

type Draft = FakeOutput<"admin/articles/drafts">["drafts"][number];

/** 作り物の server が持つ、1つの記事。 */
export type FakeArticle = FakeOutput<"admin/articles/publish"> &
  Pick<Draft, "cover" | "opening">;

/** 作り物の server に最初に置く記事のプロパティ。 */
export type FakeArticleSeed = Pick<FakeArticle, "title" | "datetime"> &
  Partial<
    Pick<
      FakeArticle,
      "summary" | "status" | "publishedAt" | "updatedAt" | "cover" | "opening"
    >
  > & {
    /** 付けたタグ。 */
    readonly tags?: readonly TagSeed[];
  };

/** 作り物の server に置く記事とタグ。 */
export type FakeArticleState = {
  /** 記事。 */
  readonly articles: readonly FakeArticleSeed[];
  /** 固定タグにしておくタグの ID の並び。 */
  readonly pinned?: readonly string[];
};

type ArticlePath =
  | "admin/articles/create"
  | "admin/articles/list"
  | "admin/articles/drafts"
  | "admin/articles/publish"
  | "admin/articles/unpublish"
  | "admin/tags/list"
  | "admin/session/get";

type ArticleReplies = { [Path in ArticlePath]: FakeReply<Path> };

const CREATED_AT = "2026-03-01T09:00:00.000Z";
const FIRST_MOMENT = Date.parse("2026-03-01T10:00:00.000Z");
const MINUTE = 60_000;
const SESSION_EXPIRES_AT = "2026-03-02T09:00:00.000Z";

const idOf = (index: number): string =>
  `019c0000-0000-7000-8000-${String(index + 1).padStart(12, "0")}`;

const newerFirst =
  (key: "datetime" | "updatedAt") =>
  (left: FakeArticle, right: FakeArticle): number =>
    Date.parse(right[key]) - Date.parse(left[key]) ||
    (left.id < right.id ? 1 : -1);

const toListItem = ({
  opening: _opening,
  ...article
}: FakeArticle): readonly ListItem[] =>
  article.status === "draft" ? [] : [{ ...article, status: article.status }];

const toDraft = ({
  id,
  title,
  updatedAt,
  tags,
  cover,
  opening,
  status,
}: FakeArticle): readonly Draft[] =>
  status === "draft" ? [{ id, title, updatedAt, tags, cover, opening }] : [];

const toSummary = ({
  cover: _cover,
  opening: _opening,
  ...summary
}: FakeArticle): FakeOutput<"admin/articles/publish"> => summary;

const seed = (article: FakeArticleSeed, index: number): FakeArticle => {
  const status = article.status ?? "draft";
  const cover = article.cover ?? null;

  return {
    id: idOf(index),
    slug: `article-${String(index + 1)}`,
    title: article.title,
    datetime: article.datetime,
    coverImageId: cover?.id ?? null,
    summary: article.summary ?? null,
    tags: [...(article.tags ?? [])],
    status,
    publishedAt:
      article.publishedAt === undefined && status !== "draft"
        ? article.datetime
        : (article.publishedAt ?? null),
    createdAt: CREATED_AT,
    updatedAt: article.updatedAt ?? article.datetime,
    cover,
    opening: article.opening ?? "",
  };
};

const compareTagIds =
  (pinned: readonly string[], counts: ReadonlyMap<string, number>) =>
  (left: TagSeed, right: TagSeed): number => {
    const leftPin = pinned.indexOf(left.id);
    const rightPin = pinned.indexOf(right.id);

    if (leftPin >= 0 || rightPin >= 0) {
      if (leftPin < 0) return 1;

      if (rightPin < 0) return -1;

      return leftPin - rightPin;
    }

    const byCount = (counts.get(right.id) ?? 0) - (counts.get(left.id) ?? 0);

    if (byCount !== 0) return byCount;

    if (left.id === right.id) return 0;

    return left.id < right.id ? -1 : 1;
  };

/** 記事とタグの procedure を、状態ごと真似る作り物の server の応答を作る。 */
export const createArticleRoutes = ({
  articles: seeds,
  pinned = [],
}: FakeArticleState) => {
  let ticks = 0;

  const now = (): string => {
    const moment = new Date(FIRST_MOMENT + ticks * MINUTE).toISOString();

    ticks += 1;

    return moment;
  };

  const counts = new Map<string, number>();

  for (const article of seeds) {
    for (const id of new Set((article.tags ?? []).map((tag) => tag.id))) {
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }

  const compareTags = compareTagIds(pinned, counts);

  let articles: FakeArticle[] = seeds.map((article, index) => {
    const seeded = seed(article, index);

    return { ...seeded, tags: seeded.tags.toSorted(compareTags) };
  });

  const tags = new Map(
    articles.flatMap((article) => article.tags).map((tag) => [tag.id, tag]),
  );

  const setStatus =
    (status: "published" | "unpublished") =>
    ({
      id,
    }: FakeInput<"admin/articles/publish">): ArticleReplies["admin/articles/publish"] => {
      const found = articles.find((article) => article.id === id);

      if (found === undefined) return { error: "NOT_FOUND" };

      const next = {
        ...found,
        status,
        publishedAt:
          status === "published" && found.status !== "published"
            ? now()
            : found.publishedAt,
      };

      articles = articles.map((article) =>
        article.id === id ? next : article,
      );

      return { output: toSummary(next) };
    };

  const createDraft = (
    input: FakeInput<"admin/articles/create">,
  ): ArticleReplies["admin/articles/create"] => {
    if (articles.some(({ slug }) => slug === input.slug)) {
      return { error: "SLUG_TAKEN" };
    }

    const moment = now();

    const created: FakeArticle = {
      id: idOf(articles.length),
      slug: input.slug,
      title: input.title,
      datetime: input.datetime,
      coverImageId: input.coverImageId,
      summary: input.summary,
      tags: [],
      status: "draft",
      publishedAt: null,
      createdAt: moment,
      updatedAt: moment,
      cover: null,
      opening: "",
    };

    articles = [...articles, created];

    return { output: { ...toSummary(created), body: input.body } };
  };

  const routes = {
    "admin/session/get": () => ({
      output: { expiresAt: SESSION_EXPIRES_AT },
    }),
    "admin/tags/list": () => ({
      output: {
        tags: [...tags.values()].toSorted(compareTags).map(({ id, name }) => ({
          id,
          name,
          pinned: pinned.includes(id),
          imageCount: 0,
          thumbnailUrls: [],
        })),
      },
    }),
    "admin/articles/list": () => ({
      output: {
        articles: articles
          .toSorted(newerFirst("datetime"))
          .flatMap((article) => toListItem(article)),
      },
    }),
    "admin/articles/drafts": () => ({
      output: {
        drafts: articles
          .toSorted(newerFirst("updatedAt"))
          .flatMap((article) => toDraft(article)),
      },
    }),
    "admin/articles/create": createDraft,
    "admin/articles/publish": setStatus("published"),
    "admin/articles/unpublish": setStatus("unpublished"),
  } satisfies FakeRoutes;

  return { routes };
};
