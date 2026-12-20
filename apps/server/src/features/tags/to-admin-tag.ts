import type { AdminTag } from "@analemma/contract";

/** 管理画面に返すタグの元になる、タグの行。 */
type AdminTagRow = {
  /** タグの ID。 */
  readonly id: string;
  /** タグの名前。 */
  readonly name: string;
  /** 固定タグの順番(普通のタグなら null)。 */
  readonly pinnedPosition: number | null;
};

/** タグの行を、固定タグかどうかを含む管理画面に返すタグにする。 */
export const toAdminTag = ({
  id,
  name,
  pinnedPosition,
}: AdminTagRow): AdminTag => ({ id, name, pinned: pinnedPosition !== null });
