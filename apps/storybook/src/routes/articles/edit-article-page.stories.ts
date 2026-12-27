import type { Meta, StoryObj } from "@storybook/react-vite";
import { userEvent, waitFor, within } from "storybook/test";

import { ARTICLE_BACKUPS } from "@/features/articles/saving/article-backup";
import { toLocale } from "@/i18n/locales";
import { RESOURCES } from "@/i18n/resources";
import { AppPreview } from "@/testing/app-preview";
import type { FakeReply, FakeRoutes } from "@/testing/create-fake-api";
import {
  createArticleRoutes,
  type FakeArticleSeed,
} from "@/testing/fake-routes/create-article-routes";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { failedReply, pendingReply } from "@/testing/fake-routes/fake-replies";
import { SAMPLE_IMAGES } from "@/testing/sample-images";

const OPENED_ID = "019c0000-0000-7000-8000-000000000001"; // 作り物の server が、1件目の記事に付ける ID

const OPENED = `/articles/${OPENED_ID}`;

const BODY = `# 冬の朝に、フィルムを1本

12月に入ってから、毎朝コーヒーを淹れる前に5分だけ外に出ている。吐く息が白く、向かいの屋根にはうっすらと霜が降りていた。

## 持っていったもの

- 古い一眼レフと、50mm のレンズ
- ISO 400 のネガを1本
- 手袋(シャッターを押すときだけ外す)

## 撮りながら考えたこと

> 寒い朝は、光が低くて長い。

影が伸びる時間は短いので、露出を決めたらあまり迷わずに押す。36枚を撮り切るのに、思ったより時間はかからなかった。

\`\`\`text
F8 1/250 — 屋根の霜
F4 1/60  — 窓の結露
\`\`\`

現像から戻ったら、ここに何枚か並べる。
`;

const DRAFT: FakeArticleSeed = {
  title: "冬の朝に、フィルムを1本",
  datetime: "2026-12-07T08:30:00+09:00",
  body: BODY,
};

const PUBLISHED: FakeArticleSeed = {
  ...DRAFT,
  status: "published",
  publishedAt: "2026-12-07T21:00:00+09:00",
  updatedAt: "2026-12-07T12:00:00.000Z",
};

const routesWith =
  (article: FakeArticleSeed, overrides: FakeRoutes = {}): (() => FakeRoutes) =>
  () => ({
    ...createImageRoutes(SAMPLE_IMAGES).routes,
    ...createArticleRoutes({ articles: [article] }).routes,
    ...overrides,
  });

/** 記事情報の欄を開き、概要を書き足す。 */
const writeSummary = async (canvasElement: HTMLElement) => {
  const { translation } =
    RESOURCES[toLocale(canvasElement.ownerDocument.documentElement.lang)];

  const screen = within(canvasElement.ownerDocument.body);

  (
    await screen.findByRole("button", {
      name: translation["articles.editor.info"],
    })
  ).click();

  await userEvent.type(
    await screen.findByRole("textbox", {
      name: new RegExp(translation["articles.editor.fields.summary"], "v"),
    }),
    "霜の朝",
  );

  return { screen, translation };
};

/** 記事情報の欄で概要を書き足し、シートなら閉じてから、上段の「更新」を押す。 */
const pressUpdate = async (canvasElement: HTMLElement): Promise<void> => {
  const { screen, translation } = await writeSummary(canvasElement);

  screen
    .queryByRole("button", { name: translation["articles.editor.closeInfo"] })
    ?.click(); // 狭い幅では、シートを閉じないと上段の操作を押せない

  await waitFor(() => {
    if (screen.queryByRole("dialog") !== null) {
      throw new Error("閉じている途中");
    }
  });

  screen
    .getByRole("button", { name: translation["articles.editor.update"] })
    .click();
};

const meta = {
  title: "screens/ArticleEditor",
  component: AppPreview,
  parameters: { layout: "fullscreen", contentLang: null, stage: null },
  args: { path: OPENED, createRoutes: routesWith(DRAFT) },
  argTypes: {
    path: { control: false },
    createRoutes: { control: false },
    seedLocalDatabase: { control: false },
  },
} satisfies Meta<typeof AppPreview>;

export default meta;

type Story = StoryObj<typeof meta>;

/** 書きかけを server に保存する下書き。 */
export const Draft: Story = {};

/** 操作の段の右の端のボタンで、記事情報の欄を開く。 */
const openInfo: NonNullable<Story["play"]> = async ({ canvasElement }) => {
  const { translation } =
    RESOURCES[toLocale(canvasElement.ownerDocument.documentElement.lang)];

  (
    await within(canvasElement).findByRole("button", {
      name: translation["articles.editor.info"],
    })
  ).click();
};

/** 記事情報の欄を開いた下書き。 */
export const InfoOpen: Story = { play: openInfo };

/** 「＋」からタグを付けると、候補の取り直しに失敗する画面。 */
export const TagsRefreshFailed: Story = {
  args: {
    /** 最初の1回だけ、タグの一覧を返す server。 */
    createRoutes: () => {
      const { routes } = createArticleRoutes({
        articles: [DRAFT],
        tags: ["手記", "写真", "冬"].map((name) => ({
          id: crypto.randomUUID(),
          name,
        })),
      });

      let loads = 0;

      return {
        ...createImageRoutes(SAMPLE_IMAGES).routes,
        ...routes,
        "admin/tags/list": () => {
          loads += 1;

          return loads > 1 ? failedReply() : routes["admin/tags/list"]();
        },
      };
    },
  },
  play: openInfo,
};

/** カバーの画像を選んである下書きの、記事情報の欄。 */
export const InfoWithCover: Story = {
  args: {
    /** 画像の一覧と、その1枚をカバーにした下書きを、作り物の server に置く。 */
    createRoutes: () => {
      const images = createImageRoutes(SAMPLE_IMAGES);
      const [image] = images.images();

      const cover =
        image === undefined
          ? null
          : {
              id: image.id,
              alt: image.alt,
              deliveryImages: image.deliveryImages,
            };

      return {
        ...images.routes,
        ...createArticleRoutes({ articles: [{ ...DRAFT, cover }] }).routes,
      };
    },
  },
  play: openInfo,
};

const tagOf = (index: number, name: string) => ({
  id: `019c0000-0000-7000-8000-0000000000a${String(index)}`,
  name,
});

const DIARY = tagOf(1, "手記");

/** 固定タグと普通のタグを付けてある下書きの、記事情報の欄。 */
export const InfoWithTags: Story = {
  args: {
    /** 固定タグ「手記」と、付いていないタグのある作り物の server を作る。 */
    createRoutes: () => ({
      ...createImageRoutes(SAMPLE_IMAGES).routes,
      ...createArticleRoutes({
        articles: [
          { ...DRAFT, tags: [DIARY, tagOf(2, "旅"), tagOf(3, "海辺")] },
        ],
        pinned: [DIARY.id],
        tags: [tagOf(4, "街歩き"), tagOf(5, "冬"), tagOf(6, "風景")],
      }).routes,
    }),
  },
  play: openInfo,
};

const MISSING_IMAGE_ID = "019b0000-0000-7000-8000-0000000000ff";

/** 本文に、公開の画像・非公開の画像・消えた画像・ID を打ち間違えた画像を書いた下書き。 */
export const WithImages: Story = {
  args: {
    /** 作り物の server に置いた画像の ID で、本文を作る。 */
    createRoutes: () => {
      const library = createImageRoutes(SAMPLE_IMAGES);
      const [ridge, , harbor] = library.images();

      const body = [
        "# 冬の朝に、フィルムを1本",
        "現像から戻った。まず、峠で撮った1枚。",
        `::image{#${ridge?.id ?? ""}}`,
        "港では、灯りが点くまで待った。",
        `::image[港の灯り。まだ公開していない1枚]{#${harbor?.id ?? ""}}`,
        "消した画像の所には、専用の画像が出る。",
        `::image{#${MISSING_IMAGE_ID}}`,
        "キャプションは残る。ID を打ち間違えても同じ。",
        `::image[峠の茶屋。画像は消した]{#${MISSING_IMAGE_ID}}`,
        "::image[打ち間違えた画像]{#harbor-2026}",
        "",
      ].join("\n\n");

      return {
        ...library.routes,
        ...createArticleRoutes({ articles: [{ ...DRAFT, body }] }).routes,
      };
    },
  },
};

const CONVERSION_MS = 8000;

/** 変換中のまま・開いて8秒後に変換が終わる・変換できなかった・消えた画像を書いた下書き。 */
export const ImageStates: Story = {
  args: {
    /** 作り物の server に変換中の画像を置き、8秒後に1枚だけ変換を終えたことにする。 */
    createRoutes: () => {
      const [finished] = SAMPLE_IMAGES;

      const library = createImageRoutes([
        { title: "変換中の画像", status: "processing" },
        { ...finished },
        { title: "変換できなかった画像", status: "unreadable" },
      ]);

      const [converting, settling, failed] = library.images();
      const getMany = library.routes["admin/images/getMany"];
      const openedAt = Date.now();

      const body = [
        "# 現像を待つ間に",
        "変換中の画像には、輪の回る絵が出る。",
        `::image[変換を待つ1枚]{#${converting?.id ?? ""}}`,
        "次の画像は、開いて8秒後に変換が終わり、本物に替わる。",
        `::image[もうすぐ届く、峠の夕暮れ]{#${settling?.id ?? ""}}`,
        "変換できなかった画像と、消えた画像。",
        `::image[読めなかった1枚]{#${failed?.id ?? ""}}`,
        `::image[消した1枚]{#${MISSING_IMAGE_ID}}`,
        "ID の無い画像は、書いた文字のまま出る。",
        "::image[ID を書き忘れた1枚]",
        "",
      ].join("\n\n");

      return {
        ...library.routes,
        ...createArticleRoutes({ articles: [{ ...DRAFT, body }] }).routes,
        "admin/images/getMany": (input) => {
          const reply = getMany(input);
          const isConverted = Date.now() - openedAt > CONVERSION_MS;

          if (!("output" in reply) || isConverted) return reply;

          const images = reply.output.images.filter(
            ({ id }) => id !== settling?.id,
          );

          if (settling && input.ids.includes(settling.id)) {
            images.push({
              ...settling,
              status: "processing",
              deliveryImages: [],
            });
          }

          return { output: { images } };
        },
      };
    },
  },
};

/** 本文の画像を読んでいる間の下書き(応答が届かない)。 */
export const ImagesLoading: Story = {
  args: {
    /** 画像を読む応答だけを、届かないままにする。 */
    createRoutes: () => ({
      ...createArticleRoutes({
        articles: [
          {
            ...DRAFT,
            body: `# 読み込みを待つ間に\n\n::image[灰色の面だけが出る]{#${MISSING_IMAGE_ID}}\n`,
          },
        ],
      }).routes,
      "admin/images/getMany": () =>
        pendingReply<FakeReply<"admin/images/getMany">>(),
    }),
  },
};

/** 書きかけをこのブラウザに保存する、公開中の記事。 */
export const Published: Story = {
  args: { createRoutes: routesWith(PUBLISHED) },
};

/** 前に開いたときにこのブラウザに残した書きかけから再開した、公開中の記事。 */
export const Restored: Story = {
  args: {
    createRoutes: routesWith(PUBLISHED),
    /** 開いた記事と同じ版を元にした書きかけを、本文に1行足して残す。 */
    seedLocalDatabase: (localDatabase) => {
      void localDatabase.table(ARTICLE_BACKUPS).save(OPENED_ID, {
        value: {
          id: OPENED_ID,
          updatedAt: "2026-12-07T12:00:00.000Z",
          slug: "article-1",
          title: "冬の朝に、フィルムを1本",
          datetime: "2026-12-07T08:30:00+09:00",
          coverImageId: null,
          summary: null,
          body: `${BODY}\n現像に出した。戻るのは来週の火曜日。\n`,
        },
        seen: null,
      });
    },
  },
};

/** 書きかけの slug がほかの記事と重なっていて、「更新」を断られた公開中の記事。 */
export const UpdateRefused: Story = {
  args: {
    createRoutes: routesWith(PUBLISHED, {
      "admin/articles/update": () => ({ error: "SLUG_TAKEN" }),
    }),
  },
  /** 上段の「更新」を押す。 */
  play: ({ canvasElement }) => pressUpdate(canvasElement),
};

/** 日時の年を消した途中で「更新」を押し、送らずに止まった、公開中の記事(広い幅で見る)。 */
export const UpdateWithPartialDatetime: Story = {
  args: { createRoutes: routesWith(PUBLISHED) },
  /** 記事情報の欄で概要を書き足し、日時の年を消してから「更新」を押す。 */
  play: async ({ canvasElement }) => {
    const { screen, translation } = await writeSummary(canvasElement);
    const [year] = screen.getAllByRole("spinbutton");

    if (year === undefined) throw new Error("日時の欄が無い");

    await userEvent.click(year);
    await userEvent.keyboard("{Backspace>5/}");

    if (screen.queryByRole("dialog") === null) {
      await userEvent.click(
        screen.getByRole("button", {
          name: translation["articles.editor.update"],
        }),
      ); // 狭い幅では、シートが上段を覆うので押せない
    }
  },
};

/** 「更新」を送っている間の、公開中の記事。 */
export const Updating: Story = {
  args: {
    createRoutes: routesWith(PUBLISHED, {
      "admin/articles/update": () =>
        pendingReply<FakeReply<"admin/articles/update">>(),
    }),
  },
  /** 上段の「更新」を押す。 */
  play: ({ canvasElement }) => pressUpdate(canvasElement),
};

/** 下書きのプレビュー。 */
export const Preview: Story = {
  args: { path: `${OPENED}?preview=true` },
};

/** 公開中の記事のプレビュー。 */
export const PublishedPreview: Story = {
  args: {
    path: `${OPENED}?preview=true`,
    createRoutes: routesWith(PUBLISHED),
  },
};

/** 非公開の記事のプレビュー。 */
export const UnpublishedPreview: Story = {
  args: {
    path: `${OPENED}?preview=true`,
    createRoutes: routesWith({ ...PUBLISHED, status: "unpublished" }),
  },
};

/** タイトルの無い下書きのプレビュー。 */
export const IncompletePreview: Story = {
  args: {
    path: `${OPENED}?preview=true`,
    createRoutes: routesWith({ ...DRAFT, title: null }),
  },
};

/** 変換中・変換できなかった・消えた画像を書いた下書きのプレビュー。 */
export const ImageStatesPreview: Story = {
  args: { ...ImageStates.args, path: `${OPENED}?preview=true` },
};

/** 下書きを保存できない server につないだ画面。 */
export const SaveFailed: Story = {
  args: {
    createRoutes: routesWith(DRAFT, {
      "admin/articles/saveDraft": () => failedReply(),
    }),
  },
};

export const Loading: Story = {
  args: {
    createRoutes: routesWith(DRAFT, {
      "admin/articles/get": () =>
        pendingReply<FakeReply<"admin/articles/get">>(),
    }),
  },
};

export const LoadFailed: Story = {
  args: {
    createRoutes: routesWith(DRAFT, {
      "admin/articles/get": () => failedReply(),
    }),
  },
};

/** ほかのタブで消した記事の画面。 */
export const Gone: Story = {
  args: { path: "/articles/019c0000-0000-7000-8000-0000000000ff" },
};
