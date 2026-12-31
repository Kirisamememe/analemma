import { z } from "zod";

import { tagSummary } from "../tags/tag-values";
import {
  checkText,
  MULTI_LINE,
  SINGLE_LINE,
  type TextRule,
} from "../text-rules";

const trimmedText = (max: number, rule: TextRule): z.ZodString =>
  checkText(z.string().trim().min(1).max(max), rule);

/** 画像の ID。 */
export const imageId = z.uuid().describe("画像の ID。");

/** ID を指定して1回に引ける、画像の枚数の上限。 */
export const IMAGE_BATCH_MAX = 100;

/** 1回の送信で送れる、写真のファイルの大きさの上限(bytes)。 */
export const PHOTO_MAX_BYTES = 64 * 1024 * 1024;

/** 管理画面から送る、写真のファイル。 */
export const photoFile = z
  .file()
  .min(1)
  .max(PHOTO_MAX_BYTES)
  .describe(
    "写真のファイル(JPEG・PNG・WebP・AVIF・HEIC)。形式は中身で見分ける。",
  );

/** 画像のタイトルの最大の文字数。 */
export const IMAGE_TITLE_MAX_LENGTH = 200;

/** 画像のタイトル。 */
export const imageTitle = trimmedText(
  IMAGE_TITLE_MAX_LENGTH,
  SINGLE_LINE,
).describe("画像のタイトル。");

/** 画像の説明。 */
export const imageDescription = trimmedText(5000, MULTI_LINE).describe(
  "画像の説明。",
);

/** 画像の alt。 */
export const imageAlt = trimmedText(1000, SINGLE_LINE).describe("画像の alt。");

/** 画像を幅の段ごとに変換した、配信用の画像。 */
export const deliveryImage = z.object({
  width: z.int().positive().describe("幅(px)。"),
  height: z.int().positive().describe("高さ(px)。"),
  url: z
    .string()
    .startsWith("/")
    .describe("配信する URL。管理画面と同じ origin の、/ で始まる path。"),
});

/** 撮影した現地の日時(UTC オフセットを含まない ISO 8601)。 */
export const imageTakenAt = z.iso
  .datetime({ local: true })
  .refine((value) => !value.endsWith("Z") && !value.startsWith("0000-"), {
    error: "UTC オフセットを含まない 0001 年以降の日時で書く",
  })
  .describe("撮影した現地の日時(UTC オフセットを含まない)。");

const imageDetails = z.object({
  id: imageId,
  title: imageTitle.nullable().describe("タイトル。無ければ null。"),
  description: imageDescription.nullable().describe("説明。無ければ null。"),
  alt: imageAlt.nullable().describe("alt。無ければ null。"),
  takenAt: imageTakenAt
    .nullable()
    .describe(
      "撮影した現地の日時(UTC オフセットを含まない)。分からなければ null。",
    ),
  takenAtOffset: z
    .string()
    .regex(/^[+\-]\d{2}:\d{2}$/v)
    .nullable()
    .describe("撮影した場所の、UTC からの時差(+09:00)。分からなければ null。"),
  camera: z.string().nullable().describe("カメラ。分からなければ null。"),
  lens: z.string().nullable().describe("レンズ。分からなければ null。"),
  focalLength: z
    .number()
    .nullable()
    .describe("焦点距離(mm)。分からなければ null。"),
  fNumber: z.number().nullable().describe("絞り(F 値)。分からなければ null。"),
  exposureTime: z
    .number()
    .nullable()
    .describe("シャッター速度(秒)。分からなければ null。"),
  iso: z.int().nullable().describe("ISO 感度。分からなければ null。"),
});

/** 公開サイトに返す画像。 */
export const publishedImage = imageDetails.extend({
  deliveryImages: z
    .array(
      deliveryImage.extend({
        url: z
          .url({ protocol: /^https?$/v })
          .describe("配信用の画像の絶対 URL。"),
      }),
    )
    .describe("配信用の画像。幅の昇順。まだ作っていなければ空。"),
});

/** ページモジュールの画像のフィールドを公開サイトに返す形。 */
export const publishedImageValue = z.discriminatedUnion("available", [
  z.object({ available: z.literal(true), image: publishedImage }),
  z.object({ available: z.literal(false) }),
]);

/** 公開サイトが取得できたかを判別できる、画像のフィールドの値。 */
export type PublishedImageValue = z.output<typeof publishedImageValue>;

/** 画像の状態。 */
const imageStatus = z
  .enum(["processing", "unreadable", "interrupted", "unpublished", "published"])
  .describe(
    "画像の状態。processing は変換中、unreadable は写真を読めずに変換できなかった、interrupted は server 側の問題で変換を終えられなかった、unpublished は非公開、published は公開。",
  );

/** 管理画面に返す画像。 */
export const adminImage = imageDetails.extend({
  tags: z.array(tagSummary).describe("画像に付けたタグ。タグの一覧と同じ順。"),
  status: imageStatus,
  publishedAt: z.iso
    .datetime({ offset: true })
    .nullable()
    .describe("最後に公開した日時。まだ公開したことがなければ null。"),
  createdAt: z.iso.datetime({ offset: true }).describe("作った日時。"),
  updatedAt: z.iso
    .datetime({ offset: true })
    .describe("タイトル・説明・alt を最後に変えた日時。"),
  deliveryImages: z
    .array(deliveryImage)
    .describe("配信用の画像。幅の昇順。まだ作っていなければ空。"),
});
