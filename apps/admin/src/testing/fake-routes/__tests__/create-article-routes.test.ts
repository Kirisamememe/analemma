import { safe } from "@orpc/client";
import { expect, test } from "bun:test";

import { createFakeApi } from "@/testing/create-fake-api";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";

const NOTE = { id: "019d0000-0000-7000-8000-000000000001", name: "Notes" };
const DAILY = { id: "019d0000-0000-7000-8000-000000000002", name: "Daily" };
const ESSAY = { id: "019d0000-0000-7000-8000-000000000003", name: "Essays" };
const PHOTO = { id: "019d0000-0000-7000-8000-000000000004", name: "Photo" };
const MISSING = "019c0000-0000-7000-8000-0000000000ff";

const COVER = {
  id: "019e0000-0000-7000-8000-000000000001",
  deliveryImages: [{ width: 640, height: 427, url: "/media/cover-640.webp" }],
};

const setUp = () =>
  createFakeApi(
    createArticleRoutes({
      pinned: [ESSAY.id, NOTE.id],
      articles: [
        {
          title: "Old",
          datetime: "2025-01-01T00:00:00Z",
          status: "published",
          cover: COVER,
          tags: [NOTE, PHOTO, ESSAY],
        },
        {
          title: "Hidden",
          datetime: "2025-06-01T00:00:00Z",
          status: "unpublished",
          tags: [PHOTO],
        },
        {
          title: "New",
          datetime: "2026-01-01T00:00:00Z",
          updatedAt: "2026-02-01T00:00:00Z",
          opening: "Winter came early.",
          tags: [DAILY, NOTE, PHOTO, ESSAY],
        },
        {
          title: "Later",
          datetime: "2026-03-01T00:00:00Z",
          updatedAt: "2026-01-15T00:00:00Z",
        },
      ],
    }).routes,
  ).api;

test("記事の一覧は、下書きを除いて日時の新しい順に返し、カバーの画像を付ける", async () => {
  const { articles } = await setUp().admin.articles.list({});

  expect(
    articles.map(({ title, status, cover }) => [title, status, cover]),
  ).toEqual([
    ["Hidden", "unpublished", null],
    ["Old", "published", COVER],
  ]);
});

test("下書きの一覧は、更新日時の新しい順に、本文の冒頭と一緒に返す", async () => {
  const { drafts } = await setUp().admin.articles.list({});

  expect(drafts.map(({ title, opening }) => [title, opening])).toEqual([
    ["New", "Winter came early."],
    ["Later", ""],
  ]);
});

test("下書きを除いて読むと、記事だけを返す", async () => {
  const api = setUp();
  const all = await api.admin.articles.list({});
  const listed = await api.admin.articles.list({ excludesDrafts: true });

  expect(listed).toEqual({ articles: all.articles, drafts: [] });
});

test("下書きを公開すると、下書きの一覧から記事の一覧へ移り、非公開に戻しても公開した日時を残す", async () => {
  const api = setUp();
  const [draft] = (await api.admin.articles.list({})).drafts;
  const id = draft?.id ?? MISSING;

  const published = await api.admin.articles.publish({ id });
  const listed = await api.admin.articles.list({});
  const unpublished = await api.admin.articles.unpublish({ id });
  const republished = await api.admin.articles.publish({ id });

  expect(published.status).toBe("published");
  expect(published.publishedAt).not.toBeNull();
  expect(listed.articles.map(({ title }) => title)).toContain("New");
  expect(listed.drafts.map(({ title }) => title)).toEqual(["Later"]);
  expect(unpublished.publishedAt).toBe(published.publishedAt);
  expect(republished.publishedAt).not.toBeNull();
  expect(Date.parse(republished.publishedAt ?? "")).toBeGreaterThan(
    Date.parse(published.publishedAt ?? ""),
  );
  expect(
    (await safe(api.admin.articles.publish({ id: MISSING }))).error,
  ).toMatchObject({
    code: "NOT_FOUND",
  });
});

test("タグの一覧と記事ごとのタグを、固定タグの順・件数の多い順・ID の昇順で返す", async () => {
  const api = setUp();

  const [{ tags }, { articles, drafts }] = await Promise.all([
    api.admin.tags.list({ scope: "articles" }),
    api.admin.articles.list({}),
  ]);

  expect(tags.map(({ name, pinned }) => [name, pinned])).toEqual([
    ["Essays", true],
    ["Notes", true],
    ["Photo", false],
    ["Daily", false],
  ]);
  expect(articles.find(({ title }) => title === "Old")?.tags).toEqual([
    ESSAY,
    NOTE,
    PHOTO,
  ]);
  expect(drafts.find(({ title }) => title === "New")?.tags).toEqual([
    ESSAY,
    NOTE,
    PHOTO,
    DAILY,
  ]);
});

test("下書きは slug が重複していても作れ、公開中・非公開にするときに、slug・タイトル・日時の不備か slug の重複があれば断る", async () => {
  const api = createFakeApi(
    createArticleRoutes({
      articles: [
        {
          title: "Listed",
          datetime: "2026-01-01T00:00:00Z",
          status: "published",
        },
      ],
    }).routes,
  ).api;

  const input = {
    slug: "article-1",
    title: "Copy",
    datetime: "2026-02-01T00:00:00Z",
    coverImageId: null,
    summary: null,
    body: "",
  };

  const copy = await api.admin.articles.create(input);

  const blank = await api.admin.articles.create({
    ...input,
    slug: "Bad_Slug",
    title: null,
    datetime: null,
  });

  expect(
    (await safe(api.admin.articles.unpublish({ id: blank.id }))).error,
  ).toMatchObject({
    code: "INCOMPLETE_ARTICLE",
    data: { fields: ["slug", "title", "datetime"] },
  });
  expect(
    (await safe(api.admin.articles.publish({ id: copy.id }))).error,
  ).toMatchObject({ code: "SLUG_TAKEN" });
  expect((await api.admin.articles.list({})).drafts).toHaveLength(2);
});
