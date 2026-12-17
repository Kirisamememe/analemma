import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import { ArticlePreview } from "../article-preview";
import type { ArticleBodyFormat } from "../logic/article-body";

import type { ArticleContent } from "@/features/articles/logic/article-content";
import { createTestApp } from "@/testing/create-test-app";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

const CONTENT: ArticleContent = {
  slug: "winter-morning",
  title: "冬の朝",
  datetime: "2026-12-08T00:00:00.000Z",
  coverImageId: null,
  summary: "霜の朝",
  body: "本文の場所",
};

const TAGS = [{ id: "019c0000-0000-7000-8000-0000000000a1", name: "手記" }];

/** 本文の1行を、画像の ID か文字として読む、作り物の本文の形式。 */
const FORMAT: ArticleBodyFormat = {
  imageIds: (source) => (source.startsWith("019b") ? [source] : []),
  render: ({ source, images }) => {
    const image = images.get(source);

    return image === undefined ? (
      source
    ) : (
      <img alt={image.alt} src={image.src} />
    );
  },
};

/** 非公開の画像が1枚ある server で、プレビューの中身を描く。 */
const setUp = async (
  change: (imageId: string | undefined) => Partial<ArticleContent> = () => ({}),
) => {
  const images = createImageRoutes([
    {
      deliveryImages: [
        { width: 640, height: 320, url: "/media/ridge/640.avif" },
      ],
      title: "夕暮れの稜線",
      alt: "赤い空と稜線",
      published: false,
    },
  ]);

  const app = createTestApp({ path: "/", routes: images.routes });

  await app.router.load();

  const { container } = render(
    <ArticlePreview
      content={{ ...CONTENT, ...change(images.images()[0]?.id) }}
      format={FORMAT}
      tags={TAGS}
    />,
    { wrapper: withAppProviders(app) },
  );

  return { calls: app.calls, preview: within(container) };
};

test("slug・概要・日時・タグ・本文を出す", async () => {
  await setUp();

  for (const text of ["winter-morning", "霜の朝", "手記", "本文の場所"]) {
    expect(screen.getByText(text)).toBeDefined();
  }

  expect(screen.getByText(/2026年12月8日/v).getAttribute("datetime")).toBe(
    CONTENT.datetime,
  );
});

test("slug・概要・日時が無い書きかけでは、無いと分かるように出す", async () => {
  await setUp(() => ({ slug: null, summary: null, datetime: null }));

  expect(screen.getAllByText("未設定")).toHaveLength(2);
  expect(screen.getByText("日時は未設定")).toBeDefined();
});

test("非公開の画像のカバーも、元の画像を出す", async () => {
  await setUp((imageId) => ({ coverImageId: imageId ?? null }));

  expect(
    await screen.findByRole("img", { name: "赤い空と稜線" }),
  ).toBeDefined();
});

test("カバーの画像がもう無ければ、枠ごと出さない", async () => {
  const { calls, preview } = await setUp(() => ({
    coverImageId: "019c0000-0000-7000-8000-0000000000ff",
  }));

  await waitFor(() => {
    expect(calls).toContain("admin/images/get");
    expect(preview.queryByRole("status")).toBeNull();
  });
  expect(preview.queryByRole("img")).toBeNull();
});

test("本文の非公開の画像も、まとめて読んで元の画像を描く", async () => {
  const { calls } = await setUp((imageId) => ({
    body: imageId?.toUpperCase().replace("019B", "019b") ?? "",
  }));

  const image = await screen.findByRole("img", { name: "赤い空と稜線" });

  expect(image.getAttribute("src")).toBe("/media/ridge/640.avif");
  expect(calls.filter((path) => path === "admin/images/getMany")).toHaveLength(
    1,
  );
});
