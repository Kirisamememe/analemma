import {
  type PublishChange,
  setPublished,
} from "@/features/images/publishing/queries/set-published.query";
import { lockImage } from "@/features/images/queries/images.query";
import { readImageRelations } from "@/features/images/queries/read-image-relations.query";
import { type AdminImage, toAdminImage } from "@/features/images/to-image";
import type { DatabaseExecutor } from "@/platform/database";

/** 画像を公開するか非公開にした結果。 */
export type PublicationChange =
  | {
      /** 画像が無かった。 */
      readonly _tag: "Missing";
    }
  | {
      /** 変換中か変換できなかった画像で、公開状態を変えられなかった。 */
      readonly _tag: "NotConverted";
    }
  | {
      /** 公開するか非公開にした。 */
      readonly _tag: "Changed";
      /** 変えた後の画像。 */
      readonly image: AdminImage;
    };

/** 画像を公開するか非公開にする。 */
export const changePublication = async (
  tx: DatabaseExecutor,
  change: PublishChange,
): Promise<PublicationChange> => {
  if (!(await lockImage(tx, change.id))) {
    return { _tag: "Missing" };
  }

  const row = await setPublished(tx, change);

  if (row === undefined) {
    return { _tag: "NotConverted" };
  }

  const relations = await readImageRelations(tx, [row.id]);

  return { _tag: "Changed", image: toAdminImage(row, relations.get(row.id)) };
};
