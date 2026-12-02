import { z } from "zod";

import { textValue } from "../kinds/content-values";

/** タグの ID。 */
export const tagId = z.uuid().describe("タグの ID。");

/** タグの ID と名前。 */
export const tagSummary = z.object({
  id: tagId,
  name: z.string().trim().max(200).pipe(textValue).describe("タグの名前。"),
});
