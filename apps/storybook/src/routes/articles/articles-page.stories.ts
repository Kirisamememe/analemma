import type { Meta, StoryObj } from "@storybook/react-vite";
import { userEvent, within } from "storybook/test";

import { AppPreview } from "@/testing/app-preview";
import type { FakeReply, FakeRoutes } from "@/testing/create-fake-api";
import {
  createArticleRoutes,
  type FakeArticleSeed,
} from "@/testing/fake-routes/create-article-routes";
import { failedReply, pendingReply } from "@/testing/fake-routes/fake-replies";
import { type SampleImageName, sampleImage } from "@/testing/sample-images";

const tag = (index: number, name: string) => ({
  id: `019d0000-0000-7000-8000-${String(index).padStart(12, "0")}`,
  name,
});

const ARTICLE = tag(1, "記事");
const NOTE = tag(2, "手記");
const TRAVEL = tag(3, "旅の記録");
const DAILY = tag(4, "日常");
const PHOTO = tag(5, "写真");
const FILM = tag(6, "フィルム");
const BOOK = tag(7, "本");
const DEV = tag(8, "開発");
const KYOTO = tag(9, "京都");

const PINNED = [ARTICLE.id, NOTE.id, TRAVEL.id];

const cover = (index: number, name: SampleImageName) => ({
  id: `019d0000-0000-7000-8000-0000000001${String(index).padStart(2, "0")}`,
  deliveryImages: sampleImage(name),
});

const DRAFTS: readonly FakeArticleSeed[] = [
  {
    title: "フィルムカメラの修理に出した話",
    opening: "シャッター幕の調子が悪くなり、近所の修理店へ預けてきた。",
    datetime: "2026-12-02T21:40:00+09:00",
    cover: cover(1, "snow-path"),
    tags: [NOTE, FILM],
  },
  {
    title: "年末に読みたい本",
    opening: "積読の中から、冬の休みにゆっくり読みたい5冊を選んだ。",
    datetime: "2026-11-30T23:10:00+09:00",
    tags: [ARTICLE, BOOK],
  },
  {
    title: "冬の金沢、2泊3日",
    opening: "雪の兼六園と、朝の近江町市場を歩いた記録。",
    datetime: "2026-11-18T08:00:00+09:00",
    cover: cover(2, "morning-lake"),
    tags: [TRAVEL],
  },
];

const ARTICLES: readonly FakeArticleSeed[] = [
  {
    title: "冬至の夜に、柚子湯",
    summary: "一年でいちばん長い夜に。",
    datetime: "2026-12-21T21:00:00+09:00",
    publishedAt: "2026-12-21T22:10:00+09:00",
    status: "published",
    tags: [NOTE, DAILY],
  },
  {
    title: "初雪の朝",
    summary: "起きたら、向かいの屋根が白かった。",
    datetime: "2026-11-28T07:30:00+09:00",
    publishedAt: "2026-11-28T08:02:00+09:00",
    status: "published",
    cover: cover(3, "green-hills"),
    tags: [NOTE, DAILY],
  },
  {
    title: "秋の奈良で、フィルムを3本使い切った",
    summary: "鹿と紅葉と、朝の参道。ISO 400 のネガで撮った108枚から並べる。",
    datetime: "2026-11-21T18:00:00+09:00",
    publishedAt: "2026-11-23T09:00:00+09:00",
    status: "published",
    cover: cover(4, "sea-mist"),
    tags: [ARTICLE, TRAVEL, PHOTO, FILM],
  },
  {
    title: "引っ越しの片づけが、まだ終わらない",
    summary: "段ボールが、あと7箱ある。",
    datetime: "2026-11-09T20:00:00+09:00",
    status: "unpublished",
    tags: [NOTE, DAILY],
  },
  {
    title: "TypeScript の型で、画面の状態を取り違えないようにする",
    summary: "判別共用体で描き分けの漏れを型検査で止める。",
    datetime: "2026-07-20T10:00:00+09:00",
    publishedAt: "2026-07-20T10:30:00+09:00",
    status: "published",
    tags: [ARTICLE, DEV],
  },
  {
    title: "京都の路地を、朝の6時に歩く",
    summary: "観光客が来る前の、まだ誰もいない石畳。",
    datetime: "2025-10-11T06:00:00+09:00",
    publishedAt: "2026-01-05T09:00:00+09:00",
    status: "published",
    cover: cover(5, "dusk-ridge"),
    tags: [NOTE, TRAVEL, KYOTO, PHOTO],
  },
  {
    title: "メモだけの記事",
    datetime: "2025-05-01T12:00:00+09:00",
    status: "published",
  },
];

const routesWith =
  (
    articles: readonly FakeArticleSeed[],
    overrides: FakeRoutes = {},
  ): (() => FakeRoutes) =>
  () => ({
    ...createArticleRoutes({ articles, pinned: PINNED }).routes,
    ...overrides,
  });

const meta = {
  title: "screens/Articles",
  component: AppPreview,
  parameters: { layout: "fullscreen", contentLang: null, stage: null },
  args: {
    path: "/articles",
    createRoutes: routesWith([...DRAFTS, ...ARTICLES]),
  },
  argTypes: {
    path: { control: false },
    createRoutes: { control: false },
  },
} satisfies Meta<typeof AppPreview>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const PublishedOrder: Story = {
  args: { path: "/articles?order=published" },
};

export const FilteredByTag: Story = {
  args: {
    path: `/articles?tags=${encodeURIComponent(JSON.stringify([NOTE.id, PHOTO.id]))}`,
  },
};

export const AllPublished: Story = {
  args: {
    createRoutes: routesWith(
      ARTICLES.filter(({ status }) => status === "published"),
    ),
  },
};

export const Empty: Story = {
  args: { createRoutes: routesWith([]) },
};

export const Loading: Story = {
  args: {
    createRoutes: routesWith([], {
      "admin/articles/list": () =>
        pendingReply<FakeReply<"admin/articles/list">>(),
      "admin/articles/drafts": () =>
        pendingReply<FakeReply<"admin/articles/drafts">>(),
    }),
  },
};

export const LoadFailed: Story = {
  args: {
    createRoutes: routesWith(DRAFTS, {
      "admin/articles/list": () => failedReply(),
    }),
  },
};

export const TagsFailed: Story = {
  args: {
    createRoutes: routesWith([...DRAFTS, ...ARTICLES], {
      "admin/tags/list": () => failedReply(),
    }),
  },
};

export const DraftsFailed: Story = {
  args: {
    createRoutes: routesWith(ARTICLES, {
      "admin/articles/drafts": () => failedReply(),
    }),
  },
};

const createServer = () =>
  createArticleRoutes({
    articles: [...DRAFTS, ...ARTICLES],
    pinned: PINNED,
  }).routes;

const later = async <Reply>(reply: Reply): Promise<Reply> => {
  await new Promise((resolve) => {
    setTimeout(resolve, 1500);
  });

  return reply;
};

/** ナビでほかの画面へ移って戻り、取得済みの一覧の表示と裏での取り直しを試す画面。 */
export const SlowServer: Story = {
  args: {
    /** 一覧とタグの応答に1.5秒かかる server。 */
    createRoutes: () => {
      const routes = createServer();

      return {
        ...routes,
        "admin/articles/list": () => later(routes["admin/articles/list"]()),
        "admin/articles/drafts": () => later(routes["admin/articles/drafts"]()),
        "admin/tags/list": () => later(routes["admin/tags/list"]()),
      };
    },
  },
};

/** ほかの画面から戻ったときの、裏での取り直しに失敗した画面。 */
export const RefreshFailed: Story = {
  args: {
    /** 一覧に戻ったときの取り直しと再試行に失敗し、その次から成功する server。 */
    createRoutes: () => {
      const routes = createServer();
      let loads = 0;

      return {
        ...routes,
        "admin/articles/list": () => {
          loads += 1;

          return loads > 1 && loads < 5
            ? failedReply()
            : routes["admin/articles/list"]();
        },
      };
    },
  },
  /** タグ管理へ移り、記事の一覧に戻る。 */
  play: async ({ canvas }) => {
    await within(await canvas.findByRole("main")).findAllByRole("listitem");

    const visit = async (path: string) => {
      const target = canvas
        .getAllByRole("link")
        .find((item) => item.getAttribute("href") === path);

      if (target === undefined) throw new Error(`${path} のリンクが無い`);

      await userEvent.click(target);
    };

    await visit("/tags");
    await visit("/articles");
  },
};
