import { z } from "zod";

const SINGLE_LINE = /^\P{Cc}*$/v;
const isWellFormed = (value: string): boolean => value.isWellFormed();

/** タグの ID。 */
export const tagId = z.uuid().describe("タグの ID。");

/** タグの名前。 */
export const tagName = z
  .string()
  .trim()
  .min(1)
  .max(16)
  .regex(SINGLE_LINE, { error: "改行と制御文字は使えない" })
  .refine(isWellFormed, { error: "対になっていないサロゲートは使えない" })
  .describe("タグの名前。");

/** タグの ID と名前。 */
export const tagSummary = z.object({
  id: tagId,
  name: tagName,
});

/** 管理画面に返す、素材によらないタグの項目。 */
export const adminTag = tagSummary.extend({
  pinned: z.boolean().describe("固定タグか。"),
});

/** 管理画面に返すタグの型。 */
export type AdminTag = z.output<typeof adminTag>;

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
