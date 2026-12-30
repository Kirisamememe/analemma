import { eq } from "drizzle-orm";

import type { TagMaterial, TagUsage } from "@analemma/contract";

import { tag } from "@/db/schema/tag";
import { countCollectionPages } from "@/features/page-modules/queries/collection-pages.query";
import {
  countAssigned,
  orderTags,
} from "@/features/tags/queries/tag-order.query";
import type { DatabaseExecutor } from "@/platform/database";

/** すべてのタグを、1つの素材に付けた件数の順に読む。 */
export const listTagRows = (db: DatabaseExecutor, material: TagMaterial) =>
  db
    .select()
    .from(tag)
    .orderBy(...orderTags(tag, material));

/** すべてのタグか ID のタグを、使用件数の内訳を添えて読む。 */
export const listTagUsageRows = async (db: DatabaseExecutor, id?: string) => {
  const rows = await db
    .select({
      tag,
      assigned: {
        images: countAssigned("images", tag.id),
        articles: countAssigned("articles", tag.id),
      },
    })
    .from(tag)
    .where(id === undefined ? undefined : eq(tag.id, id))
    .orderBy(...orderTags(tag, "all"));

  const pageModules = await countCollectionPages(db);

  return rows.map(({ tag: row, assigned }) => {
    const usage: TagUsage = {
      ...assigned,
      pageModules: pageModules.get(row.id) ?? 0,
    };

    return { ...row, usage };
  });
};
