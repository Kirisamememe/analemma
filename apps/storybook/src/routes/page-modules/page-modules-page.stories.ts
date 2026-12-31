import type { Meta, StoryObj } from "@storybook/react-vite";
import { userEvent, within } from "storybook/test";

import { AppPreview } from "@/testing/app-preview";
import type { FakeReply, FakeRoutes } from "@/testing/create-fake-api";
import {
  createPageModuleRoutes,
  type FakePageModuleSeed,
} from "@/testing/fake-routes/create-page-module-routes";
import { failedReply, pendingReply } from "@/testing/fake-routes/fake-replies";

const KINDS = [
  { name: "home", label: "トップページ", fields: [] },
  { name: "about", label: "About", fields: [] },
  { name: "legal", label: "規約のページ", fields: [] },
  { name: "portfolio", label: "ポートフォリオ", fields: [] },
  { name: "gear", label: "道具の一覧", fields: [] },
  { name: "contact", label: "連絡先のページ", fields: [] },
  { name: "links", label: "リンク集", fields: [] },
  { name: "article-list", label: "記事一覧", fields: [] },
];

const SINGLE_PAGES: readonly FakePageModuleSeed[] = [
  {
    kind: "home",
    slug: "home",
    title: "ホーム",
    published: true,
    updatedAt: "2026-11-21T03:00:00.000Z",
  },
  {
    kind: "about",
    slug: "about",
    title: "このサイトについて",
    published: true,
    updatedAt: "2026-03-01T03:00:00.000Z",
  },
  {
    kind: "legal",
    slug: "privacy",
    title: "プライバシーポリシー",
    updatedAt: "2026-03-04T03:00:00.000Z",
  },
  {
    kind: "portfolio",
    slug: "mountains",
    title: "山のある風景",
    published: true,
    updatedAt: "2026-12-25T05:16:00.000Z",
  },
  {
    kind: "gear",
    slug: "gear",
    title: "使っている道具",
    published: true,
    updatedAt: "2025-10-18T03:00:00.000Z",
  },
  {
    kind: "contact",
    slug: "contact",
    title: "連絡先",
    published: true,
    updatedAt: "2026-06-14T03:00:00.000Z",
  },
  {
    kind: "links",
    slug: "links",
    title: "好きなサイト",
    updatedAt: "2026-12-22T03:00:00.000Z",
  },
];

const ARTICLE_LISTS: readonly FakePageModuleSeed[] = [
  {
    kind: "article-list",
    slug: "notes",
    title: "手記",
    published: true,
    updatedAt: "2026-12-16T03:00:00.000Z",
  },
  {
    kind: "article-list",
    slug: "tech",
    title: "技術のメモ",
    published: true,
    updatedAt: "2026-12-09T03:00:00.000Z",
  },
];

const PAGES = [...SINGLE_PAGES, ...ARTICLE_LISTS];
const STATE = { kinds: KINDS, pageModules: PAGES };

/** 置いたページモジュールだけを返す server を作る関数。 */
const routesOf =
  (pageModules: readonly FakePageModuleSeed[]) => (): FakeRoutes =>
    createPageModuleRoutes({ kinds: KINDS, pageModules }).routes;

const meta = {
  title: "screens/PageModules",
  component: AppPreview,
  args: {
    path: "/page-modules",
    /** 1件だけの種類が7つと、2件ある種類が1つある server。 */
    createRoutes: routesOf(PAGES),
  },
  argTypes: {
    path: { control: false },
    createRoutes: { control: false },
  },
  parameters: { layout: "fullscreen", contentLang: null, stage: null },
} satisfies Meta<typeof AppPreview>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SeveralPages: Story = {};

export const SinglePageKinds: Story = {
  args: { createRoutes: routesOf(SINGLE_PAGES) },
};

export const OnePage: Story = {
  args: { createRoutes: routesOf(SINGLE_PAGES.slice(0, 1)) },
};

export const OnlyKindSections: Story = {
  args: {
    createRoutes: routesOf([
      ...ARTICLE_LISTS,
      ...["春の山", "夏の海", "秋の街", "冬の湖"].map((title, index) => ({
        kind: "portfolio",
        slug: `season-${String(index + 1)}`,
        title,
        published: index !== 1,
        updatedAt: "2026-08-04T03:00:00.000Z",
      })),
    ]),
  },
};

export const Empty: Story = {
  args: { createRoutes: routesOf([]) },
};

export const LongTitle: Story = {
  args: {
    /** 長い種類のラベルと、空白の無い長いタイトルと slug のページがある server。 */
    createRoutes: () =>
      createPageModuleRoutes({
        kinds: [
          ...KINDS,
          {
            name: "series",
            label:
              "旅行と撮影と道具の記録をまとめて紹介するとても長い名前の種類",
            fields: [],
          },
        ],
        pageModules: [
          {
            kind: "series",
            slug: "travel",
            title:
              "長いタイトルを1行に収めて、入りきらない分を省略することを確かめるためのページモジュール",
          },
          {
            kind: "about",
            slug: "about",
            title:
              "page-0123456789abcdefghijklmnopqrstuvwxyz0123456789abcdefghijklmnop",
            published: true,
          },
          ...SINGLE_PAGES.slice(0, 1),
          {
            kind: "article-list",
            slug: "page-0123456789abcdefghijklmnopqrstuvwxyz0123456789",
            title: "手記",
          },
          ...ARTICLE_LISTS.slice(1),
        ],
      }).routes,
  },
};

export const KindsLoadFailed: Story = {
  args: {
    /** 種類の一覧だけを読めない server。 */
    createRoutes: () => ({
      ...createPageModuleRoutes(STATE).routes,
      "admin/kinds/list": failedReply,
    }),
  },
};

export const PublicationPending: Story = {
  args: {
    /** 公開と非公開の切り替えのリクエストに応答しない server。 */
    createRoutes: () => ({
      ...createPageModuleRoutes(STATE).routes,
      "admin/pageModules/publish": async () =>
        pendingReply<FakeReply<"admin/pageModules/publish">>(),
      "admin/pageModules/unpublish": async () =>
        pendingReply<FakeReply<"admin/pageModules/unpublish">>(),
    }),
  },
  /** 先頭のカードのメニューから、公開状態を切り替える。 */
  play: async ({ canvas, canvasElement }) => {
    const screen = within(canvasElement.ownerDocument.body);

    const [card] = await within(await canvas.findByRole("main")).findAllByRole(
      "listitem",
    );

    if (card === undefined) throw new Error("カードが無い");

    await userEvent.click(within(card).getByRole("button"));
    await userEvent.click(await screen.findByRole("menuitem"));
  },
};

export const Loading: Story = {
  args: {
    /** ページモジュールの一覧を返さない server。 */
    createRoutes: () => ({
      ...createPageModuleRoutes(STATE).routes,
      "admin/pageModules/list": async () =>
        pendingReply<FakeReply<"admin/pageModules/list">>(),
    }),
  },
};

export const LoadFailed: Story = {
  args: {
    /** ページモジュールの一覧を読めない server。 */
    createRoutes: () => ({
      ...createPageModuleRoutes(STATE).routes,
      "admin/pageModules/list": failedReply,
    }),
  },
};
