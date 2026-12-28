import { expect, test } from "bun:test";

import {
  loadPublishedValues,
  publishedValuesQueryKey,
} from "@/features/page-modules/queries/published-values-query";
import { createFakeApi } from "@/testing/create-fake-api";

const IMAGE = "019a0000-0000-7000-8000-000000000001";
const TAG = "019d0000-0000-7000-8000-000000000001";
const references = { imageIds: [IMAGE], collectionTagIds: [TAG] };

test("中身が指す画像とタグの ID を送り、公開サイトが受け取る値を読むこと", async () => {
  const { api } = createFakeApi({
    "admin/pageModules/publishedValues": ({ imageIds, tagIds }) => ({
      output: {
        images: { [imageIds.join()]: { available: false } },
        collections: { [tagIds.join()]: { articles: [], total: 0 } },
      },
    }),
  });

  expect(await loadPublishedValues(api, references)).toEqual({
    images: { [IMAGE]: { available: false } },
    collections: { [TAG]: { articles: [], total: 0 } },
  });
});

test("指す画像かタグが違えば、キーを分けること", () => {
  expect(publishedValuesQueryKey(references)).not.toEqual(
    publishedValuesQueryKey({ ...references, imageIds: [] }),
  );
});

test("並べ替えで ID の順だけが変わっても、同じキーにして読み直さないこと", () => {
  const ids = [IMAGE, TAG];
  const reversed = ids.toReversed();

  expect(
    publishedValuesQueryKey({ imageIds: ids, collectionTagIds: ids }),
  ).toEqual(
    publishedValuesQueryKey({ imageIds: reversed, collectionTagIds: reversed }),
  );
});
