import { z } from "zod";

import { textValue } from "../kinds/content-values";

/** タグの ID。 */
export const tagId = z.uuid().describe("タグの ID。");

/** タグの ID と名前。 */
export const tagSummary = z.object({
  id: tagId,
  name: z.string().trim().max(200).pipe(textValue).describe("タグの名前。"),
});

/** タグによる絞り込みの条件。 */
export const tagFilter = z.object({
  tags: z
    .union([
      z.literal("untagged"),
      z.array(tagId.toLowerCase()).transform((ids) => [...new Set(ids)]),
    ])
    .optional()
    .describe("タグ無しは untagged。タグの ID を省くか空にすると全件。"),
  match: z
    .enum(["any", "all"])
    .optional()
    .describe("選んだタグのいずれかを含む(any、既定)か、すべて含む(all)か。"),
});

/** タグによる絞り込みの条件の型。 */
export type TagFilter = z.output<typeof tagFilter>;
