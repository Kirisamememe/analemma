import { describe, expect, test } from "bun:test";

import { resolveArticleCollection } from "../article-collection-state";

import type { ApiQueryResult } from "@/api/server-state/server-state";
import type { ArticleSummary } from "@/queries/articles-query";
import type { Tag } from "@/queries/tags-query";

const DATE = "2026-12-24T09:00:00.000Z";
const retry = (): void => undefined;
const failed = { _tag: "Failed", isRetrying: false, retry } as const;

const tag = (id: string, pinned: boolean): Tag => ({
  id,
  name: `${id}の名前`,
  pinned,
  imageCount: 0,
  thumbnailUrls: [],
});

type Seed = Pick<ArticleSummary, "id" | "status"> & Record<"tagId", string>;

const article = ({ id, status, tagId }: Seed): ArticleSummary => ({
  id,
  title: id,
  slug: id,
  status,
  datetime: DATE,
  publishedAt: DATE,
  createdAt: DATE,
  updatedAt: DATE,
  summary: null,
  coverImageId: null,
  cover: null,
  tags: [{ id: tagId, name: tagId }],
});

const loaded = <Data>(data: Data): ApiQueryResult<Data> => ({
  _tag: "Loaded",
  data,
});

const tags = loaded({ tags: [tag("手記", true), tag("旅", false)] });

const articles = loaded({
  articles: [
    article({ id: "新しい", status: "published", tagId: "手記" }),
    article({ id: "非公開", status: "unpublished", tagId: "手記" }),
    article({ id: "別のタグ", status: "published", tagId: "旅" }),
    article({ id: "古い", status: "published", tagId: "手記" }),
  ],
});

describe("resolveArticleCollection", () => {
  test("選んだ固定タグの付いた公開中の記事だけを、一覧の順のまま返す", () => {
    const state = resolveArticleCollection({ value: "手記", tags, articles });

    expect(state).toMatchObject({
      _tag: "Chosen",
      name: "手記の名前",
      articles: [{ id: "新しい" }, { id: "古い" }],
      choices: [{ id: "手記" }],
    });
  });

  test("固定が外れたタグと、もう無いタグを区別する", () => {
    const loadedBoth = { tags, articles };

    expect(
      resolveArticleCollection({ ...loadedBoth, value: "旅" }),
    ).toMatchObject({
      _tag: "Unpinned",
      name: "旅の名前",
    });
    expect(
      resolveArticleCollection({ ...loadedBoth, value: "無い" })._tag,
    ).toBe("Missing");
  });

  test("未選択なら、固定タグがあるかで分ける", () => {
    const unchosen = { value: null, articles };
    const none = loaded({ tags: [] });

    expect(resolveArticleCollection({ ...unchosen, tags })._tag).toBe(
      "Unchosen",
    );
    expect(resolveArticleCollection({ ...unchosen, tags: none })._tag).toBe(
      "NoPinnedTags",
    );
  });

  test("記事だけを読み込めなくても、選んだタグの名前と選び直す候補を残す", () => {
    const failure = { value: "手記", tags, articles: failed };

    expect(resolveArticleCollection(failure)).toMatchObject({
      _tag: "ArticlesFailed",
      name: "手記の名前",
      choices: [{ id: "手記", articles: undefined }],
    });
    expect(resolveArticleCollection({ ...failure, value: null })._tag).toBe(
      "Unchosen",
    );
  });

  test("タグを読み込めなければ、記事が届いていてもタグの失敗を返す", () => {
    expect(
      resolveArticleCollection({ value: "手記", tags: failed, articles })._tag,
    ).toBe("TagsFailed");
  });
});
