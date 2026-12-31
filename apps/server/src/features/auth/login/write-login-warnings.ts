import type { VerifiedLogin } from "@/features/auth/login/verify-login";
import type { Logger } from "@/platform/logger";

/** 検証に通ったログインか再認証の、断るほどではないが注意すべきことを、警告としてログに書く。 */
export const writeLoginWarnings = (
  logger: Logger,
  verified: VerifiedLogin,
): void => {
  const details = { passkeyId: verified.passkey.id };

  if (verified.counterWentBack) {
    logger.write({
      level: "warn",
      message: "パスキーの signCount が、保存した値から増えていない",
      details,
    });
  }

  if (verified.backupEligibilityChanged) {
    logger.write({
      level: "warn",
      message: "パスキーの BE が、登録したときと変わった",
      details,
    });
  }
};
