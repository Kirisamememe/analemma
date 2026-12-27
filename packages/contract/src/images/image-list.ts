import { z } from "zod";

import { tagFilter } from "../tags/tag-values";
import { imageId, imageTakenAt } from "./image-values";

/** 画像一覧の絞り込みと枚数の内訳に使う状態。 */
export const imageListStatus = z.enum([
  "published",
  "unpublished",
  "processing",
  "failed",
]);

/** 読むか数える画像の範囲。 */
export const imageScope = z.object({
  excludesUnpublished: z
    .boolean()
    .optional()
    .describe("非公開の画像を除くか。省くと全部の画像。"),
});

/** 画像一覧のタグと状態の条件。 */
export const imageListFilter = tagFilter.extend({
  ...imageScope.shape,
  statuses: z
    .array(imageListStatus)
    .transform((statuses) => [...new Set(statuses)])
    .optional()
    .describe("選んだ状態のいずれかに絞る。省くか空にすると全状態。"),
});

/** 画像一覧の絞り込みと並び順。 */
export const imageListOptions = imageListFilter.extend({
  order: z
    .enum(["uploaded", "taken"])
    .optional()
    .describe("アップロード順(uploaded、既定)か、撮影日時順(taken)か。"),
});

/** cursor が指す画像。 */
type CursorImage = {
  /** 画像の ID。 */
  readonly id: string;
  /** 撮影日時(無ければ null)。 */
  readonly takenAt: string | null;
};

/** cursor に含まれる画像の ID と撮影日時を読む。 */
export const readImageCursor = (cursor: string): CursorImage => {
  const separator = cursor.indexOf(":");

  return separator < 0
    ? { id: cursor, takenAt: null }
    : {
        id: cursor.slice(0, separator),
        takenAt: cursor.slice(separator + 1) || null,
      };
};

/** 一覧の画像から、その次のページを読む cursor を作る。 */
export const writeImageCursor = (
  { id, takenAt }: CursorImage,
  order: z.infer<typeof imageListOptions>["order"],
): string => (order === "taken" ? `${id}:${takenAt ?? ""}` : id);

const takenCursor = z.string().refine((value) => {
  const { id, takenAt } = readImageCursor(value);

  return (
    value.includes(":") &&
    imageId.safeParse(id).success &&
    (takenAt === null || imageTakenAt.safeParse(takenAt).success)
  );
});

/** 画像一覧の次のページを読む cursor。 */
export const imageListCursor = z.union([imageId, takenCursor]);

/** 画像一覧の1ページを読む条件。 */
export const imageListPage = imageListOptions
  .extend({
    cursor: imageListCursor
      .optional()
      .describe("前のページの nextCursor。省くと最初のページ。"),
    limit: z.int().min(1).max(100).default(50).describe("1ページの件数。"),
  })
  .refine(
    ({ order, cursor }) =>
      cursor === undefined || (order === "taken") === cursor.includes(":"),
    { error: "並び順に合う cursor を指定する", path: ["cursor"] },
  );
