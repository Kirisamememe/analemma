import { describe, expect, test } from "bun:test";

import { findFeatureCycles } from "../feature-cycles";

const SERVER = "apps/server/src/features";
const CONTRACT = "packages/contract/src";

describe("feature の間の依存の循環", () => {
  test("2つの feature が互いを import すると、両方の import を見つけること", () => {
    expect(
      findFeatureCycles([
        {
          path: `${SERVER}/tags/list-tags.ts`,
          text: 'import { matchImageScope } from "@/features/images/image-scope";',
        },
        {
          path: `${SERVER}/images/reading/list-images.ts`,
          text: 'import { matchTagFilter } from "@/features/tags/tag-filter";',
        },
      ]),
    ).toEqual([
      `${SERVER}/tags/list-tags.ts -> ${SERVER}/images/image-scope`,
      `${SERVER}/images/reading/list-images.ts -> ${SERVER}/tags/tag-filter`,
    ]);
  });

  test("3つ以上の feature をめぐる循環も見つけること", () => {
    expect(
      findFeatureCycles([
        {
          path: `${CONTRACT}/tags/tag-values.ts`,
          text: 'import { articleId } from "../articles/article-values";',
        },
        {
          path: `${CONTRACT}/articles/article-values.ts`,
          text: 'import { imageId } from "../images/image-values";',
        },
        {
          path: `${CONTRACT}/images/image-values.ts`,
          text: 'import { tagId } from "../tags/tag-values";',
        },
      ]),
    ).toEqual([
      `${CONTRACT}/tags/tag-values.ts -> ${CONTRACT}/articles/article-values`,
      `${CONTRACT}/articles/article-values.ts -> ${CONTRACT}/images/image-values`,
      `${CONTRACT}/images/image-values.ts -> ${CONTRACT}/tags/tag-values`,
    ]);
  });

  test("一方向の依存と、循環の外の import は数えないこと", () => {
    expect(
      findFeatureCycles([
        {
          path: `${SERVER}/tags/tag-filter.ts`,
          text: 'import { tag } from "@/db/schema/tag";',
        },
        {
          path: `${SERVER}/images/reading/list-images.ts`,
          text: [
            'import { matchTagFilter } from "@/features/tags/tag-filter";',
            'import { toImageList } from "./to-image-list";',
          ].join("\n"),
        },
        {
          path: `${SERVER}/articles/list-articles.ts`,
          text: 'import { orderTags } from "@/features/tags/queries/tag-order.query";',
        },
      ]),
    ).toEqual([]);
  });

  test("feature のフォルダそのものを指す import も数えること", () => {
    expect(
      findFeatureCycles([
        {
          path: `${SERVER}/tags/index.ts`,
          text: 'export { listImages } from "@/features/images";',
        },
        {
          path: `${SERVER}/images/index.ts`,
          text: 'export { createTag } from "@/features/tags";',
        },
      ]),
    ).toEqual([
      `${SERVER}/tags/index.ts -> ${SERVER}/images`,
      `${SERVER}/images/index.ts -> ${SERVER}/tags`,
    ]);
  });

  test("テストのファイルの import と、feature の外のファイルは数えないこと", () => {
    expect(
      findFeatureCycles([
        {
          path: `${SERVER}/tags/__tests__/tags.test.ts`,
          text: 'import { listImages } from "@/features/images/reading/list-images";',
        },
        {
          path: `${SERVER}/images/reading/list-images.ts`,
          text: 'import { matchTagFilter } from "@/features/tags/tag-filter";',
        },
        {
          path: `${CONTRACT}/index.ts`,
          text: 'import { tagList } from "./images/admin-tag-list";',
        },
        {
          path: `${CONTRACT}/images/admin-tag-list.ts`,
          text: 'import { adminAccess } from "../access-errors";',
        },
      ]),
    ).toEqual([]);
  });
});
