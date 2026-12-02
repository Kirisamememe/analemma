import type { ContractInputs } from "@analemma/contract";

import { lockImage } from "@/features/images/queries/images.query";
import { changeTagAssignment } from "@/features/tags/queries/tag-assignment.query";
import type { DatabaseExecutor } from "@/platform/database";

type TagChange = ContractInputs["admin"]["images"]["addTag"] & {
  /** タグを付けるか外すか。 */
  readonly change: "add" | "remove";
};

/** 画像とタグの削除を待たせて、両方があれば付け外しを行う。 */
export const changeImageTag = (
  tx: DatabaseExecutor,
  change: TagChange,
): Promise<boolean> =>
  changeTagAssignment(tx, {
    ...change,
    lockItem: lockImage,
    resource: "image",
  });
