import { and, eq } from "drizzle-orm";

import type { ContractInputs } from "@analemma/contract";

import { articleTagAssignment } from "@/db/schema/article";
import { lockArticle } from "@/features/articles/queries/articles.query";
import { lockTagForAssignment } from "@/features/tags/queries/tags.query";
import type { DatabaseExecutor } from "@/platform/database";

type TagChange = ContractInputs["admin"]["articles"]["addTag"] & {
  /** タグを付けるか外すか。 */
  readonly change: "add" | "remove";
};

/** 記事とタグの関連を書き換える。 */
export const changeArticleTag = async (
  tx: DatabaseExecutor,
  { change, id, tagId }: TagChange,
): Promise<boolean> => {
  if ((await lockArticle(tx, id)) === undefined) return false;

  if (!(await lockTagForAssignment(tx, tagId))) return false;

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
