import { z } from "zod";

import { checkText, SINGLE_LINE } from "../text-rules";

/** タグの ID。 */
export const tagId = z.uuid().describe("タグの ID。");

/** タグの名前。 */
export const tagName = checkText(
  z.string().trim().min(1).max(16),
  SINGLE_LINE,
).describe("タグの名前。");

/** タグの ID と名前。 */
export const tagSummary = z.object({
  id: tagId,
  name: tagName,
});

/** 管理画面に返す、素材によらないタグのプロパティ。 */
export const adminTag = tagSummary.extend({
  pinned: z.boolean().describe("固定タグか。"),
});

/** 管理画面に返すタグの型。 */
export type AdminTag = z.output<typeof adminTag>;

const useCount = z.int().nonnegative();

const assignedCounts = z.object({
  images: useCount.describe("タグを付けた画像の数。公開状態を問わない。"),
  articles: useCount.describe("タグを付けた記事の数。下書きも数える。"),
});

/** タグを付ける素材。 */
export const tagMaterial = assignedCounts.keyof();

/** タグを付ける素材の型。 */
export type TagMaterial = z.output<typeof tagMaterial>;

/** タグを使っているものごとの件数。 */
export const tagUsage = assignedCounts.extend({
  pageModules: useCount.describe(
    "記事コレクションの条件にタグを使うページモジュールの数。",
  ),
});

/** タグを使っているものごとの件数の型。 */
export type TagUsage = z.output<typeof tagUsage>;

/** タグの使用件数を数える範囲。 */
export const tagScope = z.enum([...tagMaterial.options, "all"]);

/** タグの使用件数を数える範囲の型。 */
export type TagScope = z.output<typeof tagScope>;

/** タグによる絞り込みの条件。 */
export const tagFilter = z.object({
  tags: z
    .union([
      z.literal("untagged"),
      z.array(tagId.toLowerCase()).transform((ids) => [...new Set(ids)]),
    ])
    .optional()
    .describe(
      "タグ無しは untagged。タグの ID を省くか空にするとタグで絞り込まない。",
    ),
  match: z
    .enum(["any", "all"])
    .optional()
    .describe("選んだタグのいずれかを含む(any、既定)か、すべて含む(all)か。"),
});

/** タグによる絞り込みの条件の型。 */
export type TagFilter = z.output<typeof tagFilter>;
