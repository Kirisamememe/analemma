import type { Meta, StoryObj } from "@storybook/react-vite";

import { AppPreview } from "@/testing/app-preview";
import type { FakeReply, FakeRoutes } from "@/testing/create-fake-api";
import {
  createPageModuleRoutes,
  type FakePageModuleSeed,
} from "@/testing/fake-routes/create-page-module-routes";
import { failedReply, pendingReply } from "@/testing/fake-routes/fake-replies";

const KINDS = [
  { name: "page", label: "基本のページ", fields: [] },
  { name: "contact", label: "連絡先のページ", fields: [] },
];

const PAGES: readonly FakePageModuleSeed[] = [
  { kind: "page", slug: "about", title: "About", published: true },
  { kind: "page", slug: "colophon", title: "Colophon", published: true },
  { kind: "contact", slug: "contact", title: "連絡先" },
  { kind: "page", slug: "privacy", title: "プライバシーポリシー" },
];

const STATE = { kinds: KINDS, pageModules: PAGES };

const meta = {
  title: "screens/PageModules",
  component: AppPreview,
  args: {
    path: "/page-modules",
    /** ページモジュールが4つある server。 */
    createRoutes: (): FakeRoutes => createPageModuleRoutes(STATE).routes,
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

export const Empty: Story = {
  args: {
    /** ページモジュールが無い server。 */
    createRoutes: () =>
      createPageModuleRoutes({ kinds: KINDS, pageModules: [] }).routes,
  },
};

export const LongTitle: Story = {
  args: {
    /** 空白の無い長いタイトルと slug のページがある server。 */
    createRoutes: () =>
      createPageModuleRoutes({
        kinds: KINDS,
        pageModules: [
          {
            kind: "page",
            slug: "page-0123456789abcdefghijklmnopqrstuvwxyz0123456789",
            title:
              "page-0123456789abcdefghijklmnopqrstuvwxyz0123456789abcdefghijklmnop",
            published: true,
          },
          ...PAGES.slice(0, 2),
        ],
      }).routes,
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
