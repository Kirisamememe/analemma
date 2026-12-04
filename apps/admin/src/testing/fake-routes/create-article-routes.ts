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
  | "admin/articles/list"
  | "admin/articles/drafts"
  | "admin/articles/publish"
  | "admin/articles/unpublish"
  | "admin/tags/list"
  | "admin/session/get";

type ArticleReplies = { [Path in ArticlePath]: FakeReply<Path> };

const CREATED_AT = "2026-03-01T09:00:00.000Z";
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

/** 記事とタグの procedure を、状態ごと真似る作り物の server の応答を作る。 */
export const createArticleRoutes = ({
  articles: seeds,
  pinned = [],
}: FakeArticleState) => {
  let articles: FakeArticle[] = seeds.map((article, index) =>
    seed(article, index),
  );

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
            ? new Date().toISOString()
            : found.publishedAt,
      };

      articles = articles.map((article) =>
        article.id === id ? next : article,
      );

      return { output: toSummary(next) };
    };

  const routes = {
    "admin/session/get": () => ({
      output: { expiresAt: SESSION_EXPIRES_AT },
    }),
    "admin/tags/list": () => ({
      output: {
        tags: [...tags.values()]
          .map(({ id, name }) => ({
            id,
            name,
            pinned: pinned.includes(id),
            imageCount: 0,
            thumbnailUrls: [],
          }))
          .toSorted(
            (left, right) => Number(right.pinned) - Number(left.pinned),
          ),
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
    "admin/articles/publish": setStatus("published"),
    "admin/articles/unpublish": setStatus("unpublished"),
  } satisfies FakeRoutes;

  return { routes };
};
