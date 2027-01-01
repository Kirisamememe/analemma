import { and, eq, ne } from "drizzle-orm";

import { passkey } from "@/db/schema/auth/passkey";
import { session } from "@/db/schema/auth/session";
import { lockAdminUser } from "@/features/auth/admin-user/queries/admin-user.query";
import type { DatabaseExecutor } from "@/platform/database";

/** 削除するパスキーと、その持ち主と今のセッション。 */
export type PasskeyDeletion = {
  /** 削除する資格情報の ID。 */
  readonly id: string;
  /** 管理者の ID。 */
  readonly adminUserId: number;
  /** ログアウトさせずに残す今のセッションの ID。 */
  readonly currentSessionId: string;
};

/** パスキーを削除した結果。 */
export type PasskeyDeletionResult =
  | {
      /** 削除した。 */
      readonly _tag: "Deleted";
      /** ログアウトさせた、ほかのセッションの数。 */
      readonly loggedOut: number;
    }
  | {
      /** 無かった。 */
      readonly _tag: "NotFound";
    }
  | {
      /** 最後の1つなので、削除しなかった。 */
      readonly _tag: "LastPasskey";
    };

/** 最後の1つでないパスキーを削除し、ほかのセッションからログアウトさせる。 */
export const deletePasskey = async (
  tx: DatabaseExecutor,
  { adminUserId, currentSessionId, id }: PasskeyDeletion,
): Promise<PasskeyDeletionResult> => {
  await lockAdminUser(tx, adminUserId);

  const owned = await tx
    .select({ id: passkey.id })
    .from(passkey)
    .where(eq(passkey.adminUserId, adminUserId));

  if (!owned.some((row) => row.id === id)) {
    return { _tag: "NotFound" };
  }

  if (owned.length <= 1) {
    return { _tag: "LastPasskey" };
  }

  await tx
    .delete(passkey)
    .where(and(eq(passkey.id, id), eq(passkey.adminUserId, adminUserId)));

  const loggedOut = await tx
    .delete(session)
    .where(
      and(
        eq(session.adminUserId, adminUserId),
        ne(session.id, currentSessionId),
      ),
    )
    .returning({ id: session.id });

  return { _tag: "Deleted", loggedOut: loggedOut.length };
};
