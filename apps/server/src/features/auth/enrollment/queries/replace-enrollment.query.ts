import { passkeyEnrollment } from "@/db/schema/auth/passkey-enrollment";
import {
  ensureAdminUser,
  lockAdminUser,
} from "@/features/auth/admin-user/queries/admin-user.query";
import type { DatabaseExecutor } from "@/platform/database";

/** 新しく発行する登録用の token。 */
export type NewEnrollment = {
  /** token の前半の ID。 */
  readonly id: string;
  /** token の後半の secret の SHA-256。 */
  readonly secretHash: Uint8Array<ArrayBuffer>;
  /** 発行した日時。 */
  readonly now: Date;
  /** 切れる日時。 */
  readonly expiresAt: Date;
};

/** 管理者の行を用意し、前の登録用の token を削除して、新しい token の行を作る。 */
export const replaceEnrollment = async (
  db: DatabaseExecutor,
  { expiresAt, id, now, secretHash }: NewEnrollment,
): Promise<void> => {
  await db.transaction(async (tx) => {
    const admin = await ensureAdminUser(tx, now);

    await lockAdminUser(tx, admin.id);

    await tx.delete(passkeyEnrollment);
    await tx.insert(passkeyEnrollment).values({
      id,
      secretHash,
      adminUserId: admin.id,
      createdAt: now,
      expiresAt,
    });
  });
};
