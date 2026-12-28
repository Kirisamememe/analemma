import { checkListedFields } from "@analemma/contract";

import type { TagSeed } from "./create-tag-routes";

import type {
  FakeInput,
  FakeOutput,
  FakeReply,
  FakeRoutes,
} from "@/testing/create-fake-api";

type ListItem = FakeOutput<"admin/articles/list">["articles"][number];

type Draft = FakeOutput<"admin/articles/list">["drafts"][number];

type Listed = FakeOutput<"admin/articles/publish">;

type Detail = FakeOutput<"admin/articles/get">;

type WithoutBody<Value> = Value extends unknown ? Omit<Value, "body"> : never;

type Summary = WithoutBody<Detail>;

/** 作り物の server が持つ、1つの記事。 */
export type FakeArticle = Summary & Pick<Draft, "cover" | "opening">;

/** 作り物の server に最初に置く記事のプロパティ。 */
export type FakeArticleSeed = Pick<Draft, "title"> &
  Pick<Listed, "datetime"> &
  Partial<
    Pick<
      FakeArticle,
      "summary" | "status" | "publishedAt" | "updatedAt" | "cover" | "opening"
    >
  > & {
    /** 付けたタグ。 */
    readonly tags?: readonly TagSeed[];
    /** 本文(省くと空)。 */
    readonly body?: string;
  };

/** 作り物の server に置く記事とタグ。 */
export type FakeArticleState = {
  /** 記事。 */
  readonly articles: readonly FakeArticleSeed[];
  /** 固定タグにしておくタグの ID の並び。 */
  readonly pinned?: readonly string[];
  /** どの記事にも付いていないタグ。 */
  readonly tags?: readonly TagSeed[];
};

type ArticlePath =
  | "admin/articles/create"
  | "admin/articles/list"
  | "admin/articles/get"
  | "admin/articles/saveDraft"
  | "admin/articles/update"
  | "admin/articles/publish"
  | "admin/articles/unpublish"
  | "admin/articles/delete"
  | "admin/articles/addTag"
  | "admin/tags/list"
  | "admin/tags/create"
  | "admin/session/get";

type ArticleReplies = { [Path in ArticlePath]: FakeReply<Path> };

const CREATED_AT = "2026-03-01T09:00:00.000Z";
const FIRST_MOMENT = Date.parse("2026-03-01T10:00:00.000Z");
const MINUTE = 60_000;
const SESSION_EXPIRES_AT = "2026-03-02T09:00:00.000Z";

const idOf = (index: number): string =>
  `019c0000-0000-7000-8000-${String(index + 1).padStart(12, "0")}`;

const newerFirst =
  <Key extends "datetime" | "updatedAt">(key: Key) =>
  (
    left: Record<Key, string> & Pick<ListItem, "id">,
    right: Record<Key, string> & Pick<ListItem, "id">,
  ): number =>
    Date.parse(right[key]) - Date.parse(left[key]) ||
    (left.id < right.id ? 1 : -1);

const toListItem = (article: FakeArticle): readonly ListItem[] => {
  if (article.status === "draft") return [];

  const { opening: _opening, ...item } = article;

  return [item];
};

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
}: Listed & Pick<FakeArticle, "cover" | "opening">): Listed => summary;

const seed = (article: FakeArticleSeed, index: number): FakeArticle => {
  const status = article.status ?? "draft";
  const cover = article.cover ?? null;
  const { title } = article;

  const common = {
    id: idOf(index),
    slug: `article-${String(index + 1)}`,
    datetime: article.datetime,
    coverImageId: cover?.id ?? null,
    summary: article.summary ?? null,
    tags: [...(article.tags ?? [])],
    publishedAt:
      article.publishedAt === undefined && status !== "draft"
        ? article.datetime
        : (article.publishedAt ?? null),
    createdAt: CREATED_AT,
    updatedAt: article.updatedAt ?? article.datetime,
    cover,
    opening: article.opening ?? "",
  };

  if (status === "draft") {
    return { ...common, status, title };
  }

  if (title === null) {
    throw new Error("公開中・非公開の記事には、タイトルが要る");
  }

  return { ...common, status, title };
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
  tags: unused = [],
}: FakeArticleState) => {
  let ticks = 0;
  let created = seeds.length; // 削除した記事の ID を、次に作る記事に使い回さない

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
    [...unused, ...articles.flatMap((article) => article.tags)].map((tag) => [
      tag.id,
      tag,
    ]),
  );

  const bodies = new Map(
    articles.map((article, index) => [article.id, seeds[index]?.body ?? ""]),
  );

  const detailOf = ({
    cover: _cover,
    opening: _opening,
    ...summary
  }: FakeArticle): Detail => ({
    ...summary,
    body: bodies.get(summary.id) ?? "",
  });

  const getArticle = ({
    id,
  }: FakeInput<"admin/articles/get">): ArticleReplies["admin/articles/get"] => {
    const found = articles.find((article) => article.id === id);

    return found === undefined
      ? { error: "NOT_FOUND" }
      : { output: detailOf(found) };
  };

  const saveDraft = ({
    id,
    body,
    baseUpdatedAt,
    ...fields
  }: FakeInput<"admin/articles/saveDraft">): ArticleReplies["admin/articles/saveDraft"] => {
    const found = articles.find((article) => article.id === id);

    if (found === undefined) return { error: "NOT_FOUND" };

    if (found.status !== "draft") return { error: "NOT_DRAFT" };

    if (Date.parse(found.updatedAt) !== Date.parse(baseUpdatedAt)) {
      return { error: "STALE" };
    }

    const next = { ...found, ...fields, updatedAt: now() };

    articles = articles.map((article) => (article.id === id ? next : article));
    bodies.set(id, body);

    const { cover: _cover, opening: _opening, ...summary } = next;

    return { output: { ...summary, body } };
  };

  const isTaken = (id: string, slug: string): boolean =>
    articles.some(
      (other) =>
        other.id !== id && other.status !== "draft" && other.slug === slug,
    );

  const update = ({
    id,
    body,
    baseUpdatedAt,
    ...fields
  }: FakeInput<"admin/articles/update">): ArticleReplies["admin/articles/update"] => {
    const found = articles.find((article) => article.id === id);

    if (found === undefined) return { error: "NOT_FOUND" };

    if (Date.parse(found.updatedAt) !== Date.parse(baseUpdatedAt)) {
      return { error: "STALE" };
    }

    if (found.status === "draft") {
      throw new Error("下書きの書き換えは、作り物の server では扱わない");
    }

    const check = checkListedFields(fields);

    if (check._tag === "Incomplete") {
      return { error: "INCOMPLETE_ARTICLE", data: { fields: check.fields } };
    }

    if (isTaken(id, check.values.slug)) return { error: "SLUG_TAKEN" };

    const next = { ...found, ...fields, ...check.values, updatedAt: now() };

    articles = articles.map((article) => (article.id === id ? next : article));
    bodies.set(id, body);

    return { output: detailOf(next) };
  };

  const setStatus =
    (status: "published" | "unpublished") =>
    ({
      id,
    }: FakeInput<"admin/articles/publish">): ArticleReplies["admin/articles/publish"] => {
      const found = articles.find((article) => article.id === id);

      if (found === undefined) return { error: "NOT_FOUND" };

      const check = checkListedFields(found);

      if (check._tag === "Incomplete") {
        return { error: "INCOMPLETE_ARTICLE", data: { fields: check.fields } };
      }

      const { values } = check;

      if (isTaken(id, values.slug)) return { error: "SLUG_TAKEN" };

      const next = {
        ...found,
        ...values,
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
    const moment = now();
    const id = idOf(created);

    created += 1;

    const summary: Extract<Summary, Record<"status", "draft">> = {
      id,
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
    };

    articles = [...articles, { ...summary, cover: null, opening: "" }];
    bodies.set(summary.id, input.body);

    return { output: { ...summary, body: input.body } };
  };

  const changeTag =
    (assigned: boolean) =>
    ({
      id,
      tagId,
    }: FakeInput<"admin/articles/addTag">): ArticleReplies["admin/articles/addTag"] => {
      const found = articles.find((article) => article.id === id);
      const tag = tags.get(tagId);

      if (found === undefined || tag === undefined) {
        return { error: "NOT_FOUND" };
      }

      const kept = found.tags.filter((attached) => attached.id !== tagId);

      const next = {
        ...found,
        tags: (assigned ? [...kept, tag] : kept).toSorted(compareTags),
      };

      articles = articles.map((article) =>
        article.id === id ? next : article,
      );

      return { output: undefined };
    };

  const createTag = ({
    name,
  }: FakeInput<"admin/tags/create">): ArticleReplies["admin/tags/create"] => {
    if ([...tags.values()].some((tag) => tag.name === name)) {
      return { error: "NAME_TAKEN" };
    }

    const tag = { id: crypto.randomUUID(), name };

    tags.set(tag.id, tag);

    return { output: tag };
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
    "admin/articles/list": ({
      excludesDrafts = false,
    }: FakeInput<"admin/articles/list"> = {}) => ({
      output: {
        articles: articles
          .flatMap((article) => toListItem(article))
          .toSorted(newerFirst("datetime")),
        drafts: excludesDrafts
          ? []
          : articles
              .flatMap((article) => toDraft(article))
              .toSorted(newerFirst("updatedAt")),
      },
    }),
    "admin/articles/create": createDraft,
    "admin/articles/get": getArticle,
    "admin/articles/saveDraft": saveDraft,
    "admin/articles/update": update,
    "admin/articles/publish": setStatus("published"),
    "admin/articles/unpublish": setStatus("unpublished"),
    "admin/articles/delete": ({ id }) => {
      if (!articles.some((article) => article.id === id)) {
        return { error: "NOT_FOUND" as const };
      }

      articles = articles.filter((article) => article.id !== id);
      bodies.delete(id);

      return { output: undefined };
    },
    "admin/articles/addTag": changeTag(true),
    "admin/articles/removeTag": changeTag(false),
    "admin/tags/create": createTag,
  } satisfies FakeRoutes;

  return { routes };
};
