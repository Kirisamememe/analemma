import { listTagUsageRows } from "@/features/images/reading/queries/tag-usage.query";
import { toTagUsageList } from "@/features/images/reading/to-tag-usage-list";
import { adminProcedures } from "@/procedures";

/** タグの一覧を、画像の使用枚数とサムネイルを付けて返す procedure(`admin.tags.list`)。 */
export const listTagUsage = adminProcedures.tags.list.handler(
  async ({ context, input }) =>
    toTagUsageList(await listTagUsageRows(context.db, input)),
);
