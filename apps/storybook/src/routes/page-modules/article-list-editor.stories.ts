import type { Meta, StoryObj } from "@storybook/react-vite";
import { screen, userEvent } from "storybook/test";

import { articleList, type PublishedArticleSummary } from "@analemma/contract";

import { AppPreview } from "@/testing/app-preview";
import type { FakeRoutes } from "@/testing/create-fake-api";
import {
  createArticleRoutes,
  type FakeArticleSeed,
} from "@/testing/fake-routes/create-article-routes";
import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";
import { failedReply, pendingReply } from "@/testing/fake-routes/fake-replies";
import { createPublishedValuesRoute } from "@/testing/fake-routes/published-values";
import { type SampleImageName, sampleImage } from "@/testing/sample-images";

const NOTE = { id: "019d0000-0000-7000-8000-000000000001", name: "手記" };
const TRAVEL = { id: "019d0000-0000-7000-8000-000000000002", name: "旅の記録" };
const NEWS = { id: "019d0000-0000-7000-8000-000000000003", name: "お知らせ" };
const PINNED = [NOTE.id, TRAVEL.id, NEWS.id];

const cover = (index: number, name: SampleImageName) => ({
  id: `019d0000-0000-7000-8000-00000000010${String(index)}`,
  deliveryImages: sampleImage(name),
});

const CAMERA = {
  takenAt: "2026-10-11T17:42:08",
  takenAtOffset: "+09:00",
  camera: "FUJIFILM X-T5",
  lens: "XF23mmF1.4 R LM WR",
  focalLength: 23,
  fNumber: 8,
  exposureTime: 0.004,
  iso: 125,
};

const published = (
  title: string,
  rest: Omit<FakeArticleSeed, "title">,
): FakeArticleSeed => ({ title, status: "published", ...rest });

const ARTICLES = [
  published("冬至の夜に、柚子湯", {
    datetime: "2026-12-21T21:00:00+09:00",
    tags: [NOTE],
  }),
  published("初雪の朝", {
    datetime: "2026-11-28T07:30:00+09:00",
    cover: cover(1, "green-hills"),
    tags: [NOTE],
  }),
  published("秋の奈良で、フィルムを3本使い切った", {
    datetime: "2026-11-21T18:00:00+09:00",
    cover: cover(2, "sea-mist"),
    tags: [TRAVEL],
  }),
  published("雨の日に、古いノートを読み返して思い出したことをまとめておく", {
    datetime: "2026-10-03T20:00:00+09:00",
    cover: cover(3, "snow-path"),
    tags: [NOTE],
  }),
  published("京都の路地を、朝の6時に歩く", {
    datetime: "2025-10-11T06:00:00+09:00",
    cover: cover(4, "dusk-ridge"),
    tags: [NOTE, TRAVEL],
  }),
];

/** 記事一覧のページを開くときの、選んであるタグと server の状態。 */
type Opened = {
  /** 選んであるタグの ID。 */
  readonly chosen?: string;
  /** タグの付いた記事。 */
  readonly articles?: readonly FakeArticleSeed[];
  /** 固定しておくタグの ID。 */
  readonly pinned?: readonly string[];
  /** 記事の項目を任意にするか。 */
  readonly optional?: boolean;
  /** 差し替える応答。 */
  readonly routes?: FakeRoutes;
};

const isPublishedWith =
  (tagId: string) =>
  ({ status, tags = [] }: FakeArticleSeed): boolean =>
    status === "published" && tags.some(({ id }) => id === tagId);

/** 記事の見本を、公開サイトが受け取る記事の概要にする。 */
const toPublishedSummary = (
  { title, datetime, cover: photo }: FakeArticleSeed,
  index: number,
): PublishedArticleSummary => ({
  slug: `article-${String(index + 1)}`,
  title: title ?? "",
  datetime,
  cover: photo
    ? {
        available: true,
        image: {
          ...CAMERA,
          id: photo.id,
          title,
          description: null,
          alt: title,
          deliveryImages: photo.deliveryImages.map((delivery) =>
            Object.assign({}, delivery, {
              url: new URL(delivery.url, "https://cms.example.com").href,
            }),
          ),
        },
      }
    : null,
  summary: null,
  listedIn: [],
});

const PAGE_ID = "019a0000-0000-7000-8000-000000000001";

const opened = ({
  chosen,
  articles = ARTICLES,
  pinned = PINNED,
  optional = false,
  routes = {},
}: Opened = {}) => ({
  /** 記事一覧のページモジュールと、固定タグの付いた記事がある server。 */
  createRoutes: (): FakeRoutes => {
    const { name, label, fields } = articleList.definition;

    const server = createPageModuleRoutes({
      kinds: [
        {
          name,
          label,
          fields: optional
            ? [
                {
                  key: "articles",
                  type: "articleCollection",
                  label: "記事",
                  optional,
                },
              ]
            : fields,
        },
      ],
      pageModules: [
        {
          kind: name,
          slug: "notes",
          title: "手記",
          content: {
            description: "日々のことを、短く書き留めています。",
            ...(chosen === undefined ? {} : { articles: chosen }),
          },
        },
      ],
    });

    const [page] = server.pageModules();

    return {
      ...createArticleRoutes({
        articles,
        pinned,
        tags: [NOTE, TRAVEL, NEWS],
      }).routes,
      ...server.routes,
      ...createPublishedValuesRoute({
        images: [],
        collections: Object.fromEntries(
          [NOTE, TRAVEL, NEWS].map(({ id }) => [
            id,
            pinned.includes(id)
              ? articles
                  .filter(isPublishedWith(id))
                  .map((article, index) => toPublishedSummary(article, index))
              : [],
          ]),
        ),
      }),
      "admin/pageModules/get": () =>
        page === undefined ? { error: "NOT_FOUND" } : { output: page },
      ...routes,
    };
  },
});

const meta = {
  title: "screens/ArticleListEditor",
  component: AppPreview,
  args: { path: "/page-modules/" + PAGE_ID, ...opened({ chosen: NOTE.id }) },
  argTypes: {
    path: { control: false },
    createRoutes: { control: false },
  },
  parameters: { layout: "fullscreen", contentLang: null, stage: null },
} satisfies Meta<typeof AppPreview>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Chosen: Story = {};

/** 360px に狭めても、タイトルが「…」で省略され、画面が横にスクロールしないことを見る。 */
export const LongTitles: Story = {
  args: opened({
    chosen: NOTE.id,
    articles: [
      published(
        "夜明けの湖畔で霧が晴れるのを待って撮影した写真と、その日の天気や機材や歩いた道のりを、忘れないうちに細かく書き残した長い記録",
        { datetime: "2026-12-24T06:30:00+09:00", tags: [NOTE] },
      ),
      ...ARTICLES,
    ],
  }),
};

export const Optional: Story = {
  args: opened({ chosen: NOTE.id, optional: true }),
};

export const Unchosen: Story = { args: opened() };

export const Choosing: Story = {
  /** 差し替える候補を開く。 */
  play: async () => {
    await userEvent.click(
      await screen.findByRole("button", { name: /^差し替える/v }),
    );
  },
};

export const NoArticles: Story = { args: opened({ chosen: NEWS.id }) };

export const Unpinned: Story = {
  args: opened({ chosen: NOTE.id, pinned: [TRAVEL.id] }),
};

export const Missing: Story = { args: opened({ chosen: PAGE_ID }) };

export const NoPinnedTags: Story = { args: opened({ pinned: [] }) };

export const Loading: Story = {
  args: opened({
    chosen: NOTE.id,
    routes: { "admin/articles/list": pendingReply },
  }),
};

export const TagsFailed: Story = {
  args: opened({ chosen: NOTE.id, routes: { "admin/tags/list": failedReply } }),
};

export const ArticlesFailed: Story = {
  args: opened({
    chosen: NOTE.id,
    routes: { "admin/articles/list": failedReply },
  }),
};
