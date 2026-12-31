import type { Meta, StoryObj } from "@storybook/react-vite";

import { articleList } from "@analemma/contract";

import { AppPreview } from "@/testing/app-preview";
import type {
  FakeOutput,
  FakeReply,
  FakeRoutes,
} from "@/testing/create-fake-api";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";
import { failedReply, pendingReply } from "@/testing/fake-routes/fake-replies";
import { createPublishedValuesRoute } from "@/testing/fake-routes/published-values";
import { SAMPLE_IMAGES } from "@/testing/sample-images";

// --------------------
// 編集画面の見本のデータと fake の server
// --------------------

const library = createImageRoutes(SAMPLE_IMAGES);
const [cover] = library.images();

const privateCover = library
  .images()
  .find((image) => image.status !== "published");

const portrait = library.images().find((image) => image.title === "細い路地");

if (!cover || !privateCover || !portrait) {
  throw new Error("見本の画像がありません");
}

const DATE = "2026-03-01T09:00:00.000Z";
const PAGE_ID = "019a0000-0000-7000-8000-000000000001";

const ABOUT = {
  name: "about",
  label: "About",
  createdAt: DATE,
  updatedAt: DATE,
  fields: [
    { key: "cover", type: "image", label: "表紙", optional: false },
    { key: "lead", type: "text", label: "リード文", optional: false },
    { key: "body", type: "longText", label: "本文", optional: false },
    { key: "website", type: "url", label: "Web サイト", optional: true },
    { key: "since", type: "number", label: "活動を始めた年", optional: true },
    {
      key: "showContact",
      type: "boolean",
      label: "連絡先を出す",
      default: true,
    },
    { key: "updated", type: "date", label: "更新日", optional: true },
    {
      key: "layout",
      type: "select",
      label: "レイアウト",
      optional: true,
      options: [
        { value: "narrow", label: "狭い" },
        { value: "wide", label: "広い" },
      ],
    },
    {
      key: "profile",
      type: "group",
      label: "プロフィール",
      optional: false,
      fields: [
        { key: "name", type: "text", label: "名前", optional: false },
        { key: "role", type: "text", label: "肩書き", optional: true },
        {
          key: "accounts",
          type: "repeat",
          label: "アカウント",
          optional: true,
          fields: [
            {
              key: "service",
              type: "text",
              label: "サービス",
              optional: false,
            },
            { key: "url", type: "url", label: "URL", optional: false },
          ],
        },
      ],
    },
    {
      key: "links",
      type: "repeat",
      label: "リンク",
      optional: true,
      fields: [
        { key: "label", type: "text", label: "表示名", optional: false },
        { key: "image", type: "image", label: "画像", optional: true },
        { key: "url", type: "url", label: "URL", optional: false },
      ],
    },
  ],
} satisfies FakeOutput<"admin/kinds/get">;

const COLOPHON = { ...ABOUT, name: "colophon", label: "Colophon" };

const KINDS: readonly FakeOutput<"admin/kinds/get">[] = [
  ABOUT,
  { ...ABOUT, ...articleList.definition },
  COLOPHON,
];

const PAGE = {
  id: PAGE_ID,
  kind: ABOUT.name,
  slug: "about",
  title: "このサイトについて",
  published: true,
  publishedAt: DATE,
  createdAt: DATE,
  updatedAt: DATE,
  content: {
    cover: cover.id,
    lead: "画像と文章を置いている個人サイトです。",
    body: "撮った写真と、旅の記録を置いています。\n更新はゆっくりです。",
    website: "https://example.com",
    since: 2014,
    showContact: true,
    updated: "2026-02-28",
    layout: "narrow",
    profile: {
      name: "Aoi",
      role: "写真を撮る人",
      accounts: [
        { service: "画像の置き場", url: "https://example.com/images" },
      ],
    },
    links: [
      {
        label: "画像",
        url: "https://example.com/images",
        image: privateCover.id,
      },
      { label: "日記", url: "https://example.com/notes" },
      { label: "連絡先", url: "https://example.com/contact" },
    ],
  },
} satisfies FakeOutput<"admin/pageModules/get">;

const signedIn = {
  ...library.routes,
  ...createPublishedValuesRoute({ images: library.images() }),
  "admin/session/get": () => ({
    output: { expiresAt: "2026-03-02T09:00:00Z" },
  }),
  "admin/kinds/list": () => ({
    output: { kinds: [...KINDS] },
  }),
  "admin/kinds/get": ({ name }) => ({
    output: KINDS.find((kind) => kind.name === name) ?? ABOUT,
  }),
  "admin/pageModules/get": () => ({ output: PAGE }),
  "admin/pageModules/create": ({ slug, title, content }) => ({
    output: { ...PAGE, slug, title, content },
  }),
  "admin/pageModules/update": ({ slug, title, content }) => ({
    output: { ...PAGE, slug, title, content },
  }),
  "admin/pageModules/publish": () => ({
    output: { ...PAGE, published: true, publishedAt: "2026-03-02T09:00:00Z" },
  }),
  "admin/pageModules/unpublish": () => ({
    output: { ...PAGE, published: false },
  }),
  "admin/pageModules/delete": () => ({ output: undefined }),
  "admin/pageModules/list": () => ({ output: { pageModules: [] } }),
} satisfies FakeRoutes;

const meta = {
  title: "screens/PageModuleEditor",
  component: AppPreview,
  args: {
    path: "/page-modules/" + PAGE_ID,
    /** 中身の入ったページモジュールがある server。 */
    createRoutes: (): FakeRoutes => signedIn,
  },
  argTypes: {
    path: { control: false },
    createRoutes: { control: false },
  },
  parameters: { layout: "fullscreen", contentLang: null, stage: null },
} satisfies Meta<typeof AppPreview>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Edit: Story = {};

// --------------------
// 画像のフィールド
// --------------------

const imageArgs = (coverId?: string, optional = false) => ({
  /** 表紙を指定した状態で開き、保存時に定義で中身を確かめる server。 */
  createRoutes: () => {
    const { cover: _, ...rest } = PAGE.content;
    const content = coverId === undefined ? rest : { ...rest, cover: coverId };

    const fields = ABOUT.fields.map((field) =>
      field.type === "image" ? { ...field, optional } : field,
    );

    const server = createPageModuleRoutes({
      kinds: [{ name: ABOUT.name, label: ABOUT.label, fields }],
      pageModules: [{ ...PAGE, content }],
    });

    return {
      ...library.routes,
      ...server.routes,
      ...createPublishedValuesRoute({ images: library.images() }),
    };
  },
});

export const SelectedImage: Story = { args: imageArgs(cover.id, true) };

export const PortraitImage: Story = { args: imageArgs(portrait.id, true) };

export const EmptyImage: Story = { args: imageArgs(undefined, true) };
export const UnpublishedImage: Story = { args: imageArgs(privateCover.id) };
export const MissingImage: Story = { args: imageArgs(PAGE_ID) };

export const ImageLoadFailed: Story = {
  args: {
    /** 画像の詳細取得が失敗する server。 */
    createRoutes: () => ({
      ...imageArgs(cover.id, true).createRoutes(),
      "admin/images/get": failedReply,
    }),
  },
};

export const RequiredImageError: Story = { args: imageArgs() };

// --------------------
// ページモジュールの作成・保存・削除
// --------------------

export const Create: Story = {
  args: { path: "/page-modules/new?kind=about" },
};

export const KindGone: Story = {
  args: {
    path: "/page-modules/new?kind=about",
    /** 選んだ種類が無い server。 */
    createRoutes: () => ({
      ...signedIn,
      "admin/kinds/get": () => ({ error: "NOT_FOUND" }),
    }),
  },
};

export const SlugTaken: Story = {
  args: {
    /** 保存すると slug の重複で断る server。 */
    createRoutes: () => ({
      ...signedIn,
      "admin/pageModules/update": () => ({ error: "SLUG_TAKEN" }),
    }),
  },
};

export const InvalidContent: Story = {
  args: {
    /** 保存すると中身の issue を返す server。 */
    createRoutes: () => ({
      ...signedIn,
      "admin/pageModules/update": () => ({
        error: "INVALID_CONTENT",
        data: {
          issues: [
            { path: ["lead"], code: "too_big", message: "Too big" },
            { path: ["profile", "name"], code: "invalid_type", message: "" },
            { path: ["profile", "accounts", 0], code: "custom", message: "" },
            { path: ["links"], code: "custom", message: "Invalid" },
            { path: ["links", 1, "url"], code: "invalid_format", message: "" },
            { path: ["retired"], code: "invalid_type", message: "" },
          ],
        },
      }),
    }),
  },
};

export const InvalidRepeatItem: Story = {
  args: {
    /** 保存すると最初のアカウントに誤りを返す server。 */
    createRoutes: () => ({
      ...signedIn,
      "admin/pageModules/update": () => ({
        error: "INVALID_CONTENT",
        data: {
          issues: [
            { path: ["profile", "accounts", 0], code: "custom", message: "" },
          ],
        },
      }),
    }),
  },
};

export const Saving: Story = {
  args: {
    /** 保存に少し時間がかかる server。 */
    createRoutes: () => ({
      ...signedIn,
      "admin/pageModules/update": async (input) => {
        await new Promise<void>((resolve) => {
          setTimeout(resolve, 2500);
        });

        return signedIn["admin/pageModules/update"](input);
      },
    }),
  },
};

export const SaveFailed: Story = {
  args: {
    /** 保存すると想定外の失敗を返す server。 */
    createRoutes: () => ({
      ...signedIn,
      "admin/pageModules/update": failedReply,
    }),
  },
};

export const DeleteFailed: Story = {
  args: {
    /** 削除すると想定外の失敗を返す server。 */
    createRoutes: () => ({
      ...signedIn,
      "admin/pageModules/delete": failedReply,
    }),
  },
};

// --------------------
// 読み込みの途中と失敗
// --------------------

export const Loading: Story = {
  args: {
    /** 種類の定義がいつまでも届かない server。 */
    createRoutes: () => ({
      ...signedIn,
      "admin/kinds/get": () => pendingReply<FakeReply<"admin/kinds/get">>(),
    }),
  },
};

export const KindLoadFailed: Story = {
  args: {
    /** ページモジュールを取得でき、種類の取得だけが失敗する server。 */
    createRoutes: () => ({
      ...signedIn,
      "admin/kinds/get": failedReply,
    }),
  },
};

export const PageLoadFailed: Story = {
  args: {
    /** ページモジュールを取得できない server。 */
    createRoutes: () => ({
      ...signedIn,
      "admin/pageModules/get": failedReply,
    }),
  },
};

export const KindsLoadFailed: Story = {
  args: {
    path: "/page-modules/new",
    /** 選べる種類の一覧を取得できない server。 */
    createRoutes: () => ({
      ...signedIn,
      "admin/kinds/list": failedReply,
    }),
  },
};

export const NewKindLoadFailed: Story = {
  args: {
    path: "/page-modules/new?kind=about",
    /** 選んだ種類の定義を取得できない server。 */
    createRoutes: () => ({
      ...signedIn,
      "admin/kinds/get": failedReply,
    }),
  },
};

export const DeletedElsewhere: Story = {
  args: {
    /** 削除すると `NOT_FOUND` を返す server(ほかで削除されていたときの Dialog)。 */
    createRoutes: () => ({
      ...signedIn,
      "admin/pageModules/delete": () => ({ error: "NOT_FOUND" }),
    }),
  },
};

export const PageGone: Story = {
  args: {
    /** ページモジュールが無い server。 */
    createRoutes: () => ({
      ...signedIn,
      "admin/pageModules/get": () => ({ error: "NOT_FOUND" }),
    }),
  },
};
