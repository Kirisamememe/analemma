import { and, eq } from "drizzle-orm";

import type { ContractInputs } from "@analemma/contract";

import { articleTagAssignment } from "@/db/schema/article";
import { tag } from "@/db/schema/tag";
import { lockArticle } from "@/features/articles/editing/queries/save-article.query";
import type { DatabaseExecutor } from "@/platform/database";

type TagChange = ContractInputs["admin"]["articles"]["addTag"] & {
  /** タグを付けるか外すか。 */
  readonly change: "add" | "remove";
};

/** 記事とタグの削除を待たせて、両方があれば付け外しを行う。 */
export const changeArticleTag = async (
  tx: DatabaseExecutor,
  { change, id, tagId }: TagChange,
): Promise<boolean> => {
  if (!(await lockArticle(tx, id))) return false;

  const [existing] = await tx
    .select({ id: tag.id })
    .from(tag)
    .where(eq(tag.id, tagId))
    .for("key share");

  if (!existing) return false;

  if (change === "add") {
    await tx
      .insert(articleTagAssignment)
      .values({ articleId: id, tagId })
      .onConflictDoNothing();
  } else {
    await tx
      .delete(articleTagAssignment)
      .where(
        and(
          eq(articleTagAssignment.articleId, id),
          eq(articleTagAssignment.tagId, tagId),
        ),
      );
  }

  return true;
};
