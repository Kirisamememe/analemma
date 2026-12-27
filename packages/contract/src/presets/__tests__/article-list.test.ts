import { expect, expectTypeOf, test } from "bun:test";

import type { PublishedArticleSummary } from "../../articles/public-articles";
import { type KindContent, defineKind } from "../../define-kind/define-kind";
import { text } from "../../define-kind/fields";
import { kindDefinitionList } from "../../kinds/kind-definition";
import { toContentSchema } from "../../kinds/to-content-schema";
import { articleList } from "../article-list";

test("自分で定義した種類と一緒に CMS に送れ、管理画面で保存する中身を検査できること", () => {
  const about = defineKind({
    name: "about",
    label: "自己紹介",
    fields: { headline: text({ label: "見出し" }) },
  });

  const kinds = [about.definition, articleList.definition];
  expect(kindDefinitionList.parse(kinds)).toEqual(kinds);

  const saved = toContentSchema({
    fields: articleList.definition.fields,
    unknownKeys: "keep",
  });

  const tagId = "019b0000-0000-7000-8000-000000000001";
  expect(saved.safeParse({ articles: tagId }).success).toBe(true);
  expect(saved.safeParse({ description: "旅の記録" }).success).toBe(false);
});

test("公開 API が返した中身を、説明と記事の概要の並びとして型付きで読めること", () => {
  const content = {
    description: "旅の記録",
    articles: [
      {
        slug: "winter-walk",
        title: "冬の散歩",
        datetime: "2026-01-01T00:00:00.000Z",
        cover: null,
        summary: null,
        listedIn: [{ kind: "article-list", slug: "notes" }],
      },
    ],
  };

  expect(articleList.content.parse(content)).toEqual(content);
  expectTypeOf<KindContent<typeof articleList>>().toEqualTypeOf<{
    /** 説明。 */
    description?: string | undefined;
    /** 固定タグで集めた記事の概要。 */
    articles: PublishedArticleSummary[];
  }>();
});
