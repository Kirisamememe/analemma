import { eq } from "drizzle-orm";

import { tag } from "@/db/schema/tag";
import { listTagUsageRows } from "@/features/tags/queries/tag-usage.query";
import { lockTags } from "@/features/tags/queries/tags.query";
import type { Database } from "@/platform/database";

/** どこにも使っていないタグを削除する。 */
export const deleteUnusedTag = (db: Database, id: string) =>
  db.transaction(async (tx) => {
    await lockTags(tx);

    await tx
      .select({ id: tag.id })
      .from(tag)
      .where(eq(tag.id, id))
      .for("update"); // 付けている途中の素材の確定を待ってから、次の文で数える

    const [row] = await listTagUsageRows(tx, id);

    if (!row) return { _tag: "Missing" } as const;

    if (Object.values(row.usage).some((count) => count > 0)) {
      return { _tag: "InUse" } as const;
    }

    await tx.delete(tag).where(eq(tag.id, row.id));

    return { _tag: "Deleted" } as const;
  });
