import { safe } from "@orpc/client";
import { expect, test } from "bun:test";

import { createFakeApi } from "@/testing/create-fake-api";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";

const NOTE = { id: "019d0000-0000-7000-8000-000000000001", name: "Notes" };
const DAILY = { id: "019d0000-0000-7000-8000-000000000002", name: "Daily" };
const MISSING = "019c0000-0000-7000-8000-0000000000ff";

const COVER = {
  id: "019e0000-0000-7000-8000-000000000001",
  deliveryImages: [{ width: 640, height: 427, url: "/media/cover-640.webp" }],
};

const setUp = () =>
  createFakeApi(
    createArticleRoutes({
      pinned: [NOTE.id],
      articles: [
        {
          title: "Old",
          datetime: "2025-01-01T00:00:00Z",
          status: "published",
          cover: COVER,
        },
        {
          title: "Hidden",
          datetime: "2025-06-01T00:00:00Z",
          status: "unpublished",
        },
        {
          title: "New",
          datetime: "2026-01-01T00:00:00Z",
          updatedAt: "2026-02-01T00:00:00Z",
          opening: "Winter came early.",
          tags: [DAILY, NOTE],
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
  const { articles } = await setUp().admin.articles.list();

  expect(
    articles.map(({ title, status, cover }) => [title, status, cover]),
  ).toEqual([
    ["Hidden", "unpublished", null],
    ["Old", "published", COVER],
  ]);
});

test("下書きの一覧は、更新日時の新しい順に書き出しと一緒に返す", async () => {
  const { drafts } = await setUp().admin.articles.drafts();

  expect(drafts.map(({ title, opening }) => [title, opening])).toEqual([
    ["New", "Winter came early."],
    ["Later", ""],
  ]);
});

test("下書きを公開すると、下書きの一覧から記事の一覧へ移り、非公開に戻しても公開した日時を残す", async () => {
  const api = setUp();
  const [draft] = (await api.admin.articles.drafts()).drafts;
  const id = draft?.id ?? MISSING;

  const published = await api.admin.articles.publish({ id });
  const listed = await api.admin.articles.list();
  const drafts = await api.admin.articles.drafts();
  const unpublished = await api.admin.articles.unpublish({ id });

  expect(published.status).toBe("published");
  expect(published.publishedAt).not.toBeNull();
  expect(listed.articles.map(({ title }) => title)).toContain("New");
  expect(drafts.drafts.map(({ title }) => title)).toEqual(["Later"]);
  expect(unpublished.publishedAt).toBe(published.publishedAt);
  expect(
    (await safe(api.admin.articles.publish({ id: MISSING }))).error,
  ).toMatchObject({
    code: "NOT_FOUND",
  });
});

test("記事に付けたタグを、固定タグを先にして返す", async () => {
  const { tags } = await setUp().admin.tags.list();

  expect(tags.map(({ name, pinned }) => [name, pinned])).toEqual([
    ["Notes", true],
    ["Daily", false],
  ]);
});
