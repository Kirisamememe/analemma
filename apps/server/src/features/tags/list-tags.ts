import { listTagRows } from "@/features/tags/queries/list-tags.query";
import { toTagList } from "@/features/tags/to-tag-list";
import { adminProcedures } from "@/procedures";

/** タグの一覧を返す procedure。 */
export const listTags = adminProcedures.tags.list.handler(
  async ({ context, input }) => toTagList(await listTagRows(context.db, input)),
);
