import type { Meta, StoryObj } from "@storybook/react-vite";

import { type KindDefinitionInput, articleList } from "@analemma/contract";

import { AppPreview } from "@/testing/app-preview";
import type { FakeRoutes } from "@/testing/create-fake-api";
import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";
import { failedReply } from "@/testing/fake-routes/fake-replies";

const CUSTOM_KINDS: readonly KindDefinitionInput[] = [
  {
    name: "about",
    label: "About",
    fields: [
      { key: "cover", type: "image", label: "表紙" },
      { key: "lead", type: "text", label: "リード文" },
      { key: "body", type: "longText", label: "本文" },
      { key: "website", type: "url", label: "Web サイト", optional: true },
      {
        key: "since",
        type: "number",
        label: "活動を始めた年",
        optional: true,
      },
      { key: "showContact", type: "boolean", label: "連絡先を出す" },
      { key: "updated", type: "date", label: "更新日", optional: true },
      {
        key: "layout",
        type: "select",
        label: "レイアウト",
        optional: true,
        options: [{ value: "narrow", label: "狭い" }],
      },
      {
        key: "profile",
        type: "group",
        label: "プロフィール",
        fields: [
          { key: "name", type: "text", label: "名前" },
          { key: "role", type: "text", label: "肩書き", optional: true },
          {
            key: "accounts",
            type: "repeat",
            label: "アカウント",
            fields: [
              { key: "service", type: "text", label: "サービス" },
              { key: "url", type: "url", label: "URL" },
            ],
          },
        ],
      },
      {
        key: "links",
        type: "repeat",
        label: "リンク",
        fields: [
          { key: "label", type: "text", label: "表示名" },
          { key: "image", type: "image", label: "画像", optional: true },
          { key: "url", type: "url", label: "URL" },
        ],
      },
    ],
  },
  {
    name: "contact",
    label: "連絡先のページ",
    fields: [
      { key: "lead", type: "longText", label: "案内文" },
      {
        key: "accounts",
        type: "repeat",
        label: "連絡先",
        fields: [
          { key: "service", type: "text", label: "サービス" },
          { key: "url", type: "url", label: "URL" },
        ],
      },
    ],
  },
  {
    name: "gear",
    label: "道具の一覧",
    fields: [
      { key: "lead", type: "text", label: "リード文", optional: true },
      {
        key: "items",
        type: "repeat",
        label: "道具",
        fields: [
          { key: "image", type: "image", label: "画像" },
          { key: "name", type: "text", label: "名前" },
          {
            key: "category",
            type: "select",
            label: "分類",
            options: [{ value: "camera", label: "カメラ" }],
          },
          {
            key: "note",
            type: "longText",
            label: "使っている理由",
            optional: true,
          },
        ],
      },
    ],
  },
  {
    name: "policy",
    label: "規約のページ",
    fields: [
      { key: "effective", type: "date", label: "施行日" },
      { key: "body", type: "longText", label: "本文" },
    ],
  },
  {
    name: "top",
    label: "トップページ",
    fields: [
      { key: "hero", type: "image", label: "メインの画像" },
      { key: "message", type: "text", label: "ひとこと" },
      {
        key: "notes",
        type: "articleCollection",
        label: "最近の手記",
        optional: true,
      },
      { key: "showGear", type: "boolean", label: "道具の一覧を出す" },
    ],
  },
];

const PAGE_MODULES = [
  { kind: "article-list", slug: "notes", title: "手記" },
  { kind: "article-list", slug: "tech", title: "技術のメモ" },
  { kind: "about", slug: "about", title: "このサイトについて" },
  { kind: "top", slug: "home", title: "ホーム" },
];

/** プリセットに `customKinds` を足した種類を返す server を作る関数。 */
const routesOf =
  (customKinds: readonly KindDefinitionInput[]) => (): FakeRoutes =>
    createPageModuleRoutes({
      kinds: [articleList.definition, ...customKinds],
      pageModules: PAGE_MODULES.filter(
        ({ kind }) =>
          kind === articleList.name ||
          customKinds.some(({ name }) => name === kind),
      ),
    }).routes;

const meta = {
  title: "screens/PageModuleKinds",
  component: AppPreview,
  args: {
    path: "/page-modules/new",
    /** プリセットと、フィールドの数が違うカスタムの種類がある server。 */
    createRoutes: routesOf(CUSTOM_KINDS),
  },
  argTypes: {
    path: { control: false },
    createRoutes: { control: false },
  },
  parameters: { layout: "fullscreen", contentLang: null, stage: null },
} satisfies Meta<typeof AppPreview>;

export default meta;

type Story = StoryObj<typeof meta>;

export const WithCustomKinds: Story = {};

export const PresetsOnly: Story = { args: { createRoutes: routesOf([]) } };

export const CountsLoadFailed: Story = {
  args: {
    /** ページモジュールの一覧だけを読めず、作った件数が分からない server。 */
    createRoutes: () => ({
      ...routesOf(CUSTOM_KINDS)(),
      "admin/pageModules/list": failedReply,
    }),
  },
};
