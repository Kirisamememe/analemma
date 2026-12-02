import type { ContractInputs } from "@analemma/contract";

import { lockArticle } from "@/features/articles/editing/queries/save-article.query";
import { changeTagAssignment } from "@/features/tags/queries/tag-assignment.query";
import type { DatabaseExecutor } from "@/platform/database";

type TagChange = ContractInputs["admin"]["articles"]["addTag"] & {
  /** タグを付けるか外すか。 */
  readonly change: "add" | "remove";
};

const hasLockedArticle = async (
  tx: DatabaseExecutor,
  id: string,
): Promise<boolean> => (await lockArticle(tx, id)) !== undefined;

/** 記事とタグの関連を書き換える。 */
export const changeArticleTag = (
  tx: DatabaseExecutor,
  change: TagChange,
): Promise<boolean> =>
  changeTagAssignment(tx, {
    ...change,
    lockItem: hasLockedArticle,
    resource: "article",
  });
