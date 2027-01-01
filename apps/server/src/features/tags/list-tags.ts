import {
  listTagRows,
  listTagUsageRows,
} from "@/features/tags/queries/tag-usage.query";
import { toAdminTag } from "@/features/tags/to-admin-tag";
import { adminProcedures } from "@/procedures";

/** すべてのタグを、求めた範囲の件数の順に並べて返す procedure。 */
export const listTags = adminProcedures.tags.list.handler(
  async ({ context: { db }, input: { scope } }) => {
    if (scope === "all") {
      const rows = await db.transaction((tx) => listTagUsageRows(tx), {
        isolationLevel: "repeatable read",
        accessMode: "read only",
      });

      return {
        scope,
        tags: rows.map((row) => ({ ...toAdminTag(row), usage: row.usage })),
      };
    }

    const rows = await listTagRows(db, scope);

    return { scope, tags: rows.map((row) => toAdminTag(row)) };
  },
);
