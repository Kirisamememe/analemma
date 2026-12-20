import type { Meta, StoryObj } from "@storybook/react-vite";
import { QueryClientProvider } from "@tanstack/react-query";
import { RouterContextProvider } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";

import type { ArticleContent } from "@/features/articles/logic/article-content";
import { ArticlePreview } from "@/features/articles/preview/article-preview";
import { articleBodyFormat } from "@/routes/articles/article-body-format";
import type { FakeReply, FakeRoutes } from "@/testing/create-fake-api";
import { createTestApp } from "@/testing/create-test-app";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { failedReply, pendingReply } from "@/testing/fake-routes/fake-replies";
import { SAMPLE_IMAGES } from "@/testing/sample-images";

const TAGS = [
  { id: "019c0000-0000-7000-8000-000000000020", name: "山" },
  { id: "019c0000-0000-7000-8000-000000000021", name: "写真" },
];

const bodyWith = (lake: string, harbor: string): string => `# 雲海の上の日の出

山小屋の朝は早い。三時半には周りの人が支度を始めていて、つられて起き出した。外はまだ真っ暗で、風が冷たかった[^1]。

::image[雲海の朝]{#${lake}}

## 持っていったもの

- 古い一眼レフと、50mm の**レンズ**
- [x] ISO 400 のネガを1本

> 寒い朝は、光が低くて長い。

| 絞り | 速度 | 場所 |
| :--- | ---: | :--: |
| F8 | 1/250 | 稜線 |
| F4 | 1/60 | 小屋 |

\`\`\`text
F8 1/250 — 稜線
\`\`\`

::image{#${harbor}}

歩いた道は[地図](https://example.com/)に残した。

[^1]: 気温は4度だった。
`;

/** プレビューの見本の値。 */
type PreviewArgs = {
  /** カバーがあるか。 */
  hasCover: boolean;
  /** 見本の内容から変える所。 */
  change: Partial<ArticleContent>;
  /** 作り物の server の応答を差し替える所。 */
  overrides: FakeRoutes;
};

const PreviewSample = ({
  hasCover,
  change,
  overrides,
}: PreviewArgs): ReactNode => {
  const [{ app, content }] = useState(() => {
    const library = createImageRoutes(SAMPLE_IMAGES);
    const [cover, lake, harbor] = library.images();

    return {
      app: createTestApp({
        path: "/",
        routes: { ...library.routes, ...overrides },
      }),
      content: {
        slug: "unkai-no-hinode",
        title: "雲海の上の日の出",
        datetime: "2025-08-12T21:30:00+09:00",
        coverImageId: hasCover ? (cover?.id ?? null) : null,
        summary:
          "三時半に山小屋を出て、稜線で雲海の上に日が昇るのを待った。歩いた道と、露出の合わせ方の記録。",
        body: bodyWith(lake?.id ?? "", harbor?.id ?? ""),
        ...change,
      },
    };
  });

  return (
    <QueryClientProvider client={app.queryClient}>
      <RouterContextProvider router={app.router}>
        <ArticlePreview
          content={content}
          format={articleBodyFormat}
          tags={TAGS}
        />
      </RouterContextProvider>
    </QueryClientProvider>
  );
};

const meta = {
  title: "features/articles/ArticlePreview",
  component: PreviewSample,
  parameters: { layout: "fullscreen", stage: null },
  args: { hasCover: true, change: {}, overrides: {} },
  argTypes: {
    change: { control: false },
    overrides: { control: false },
  },
} satisfies Meta<typeof PreviewSample>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** カバー・slug・概要・日時・タイトルの無い書きかけ。 */
export const Unfilled: Story = {
  args: {
    hasCover: false,
    change: {
      slug: null,
      title: null,
      datetime: null,
      summary: null,
      body: "書き始めの1行。",
    },
  },
};

/** カバーと本文の画像を読み込んでいる間。 */
export const ImagesLoading: Story = {
  args: {
    overrides: {
      /** 1枚の画像の応答を返さない。 */
      "admin/images/get": () => pendingReply<FakeReply<"admin/images/get">>(),
      /** まとめて読む画像の応答を返さない。 */
      "admin/images/getMany": () =>
        pendingReply<FakeReply<"admin/images/getMany">>(),
    },
  },
};

/** カバーと本文の画像を読み込めなかったとき。 */
export const ImagesFailed: Story = {
  args: {
    overrides: {
      /** 1枚の画像を返せない。 */
      "admin/images/get": () => failedReply(),
      /** まとめて読む画像を返せない。 */
      "admin/images/getMany": () => failedReply(),
    },
  },
};
