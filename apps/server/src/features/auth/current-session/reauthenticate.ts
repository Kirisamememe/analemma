import type { RequestContext } from "@/context";
import {
  type Reauthentication,
  type ReauthenticationGone,
  recordReauthentication,
} from "@/features/auth/current-session/queries/record-reauthentication.query";
import type { AuthenticationCredentialInput } from "@/features/auth/login/decode-authentication-credential";
import { verifyLogin } from "@/features/auth/login/verify-login";
import { writeLoginWarnings } from "@/features/auth/login/write-login-warnings";
import type { Session } from "@/features/auth/session/resume-session";
import type { DatabaseExecutor } from "@/platform/database";

/** ログイン中の管理者のリクエストの依存。 */
export type AdminRequestContext = RequestContext & {
  /** ログイン中のセッション。 */
  readonly session: Session;
};

/** 再認証の検証に必要なリクエストの依存。 */
export type ReauthenticationContext = Pick<
  AdminRequestContext,
  "db" | "challenges" | "relyingParty" | "logger" | "session"
>;

/** 再認証を求めた procedure と、届いた資格情報と、現在日時。 */
export type ReauthenticationRequest = {
  /** 再認証を求めた procedure の識別子。 */
  readonly action: string;
  /** 今のパスキーで確かめ直した、ログインの資格情報。 */
  readonly assertion: AuthenticationCredentialInput;
  /** リクエストを受けた日時。 */
  readonly now: Date;
};

/** 再認証が通った結果。 */
export type Reauthenticated = {
  /** 確かめ直せた。 */
  readonly _tag: "Reauthenticated";
};

/** 再認証の結果。 */
export type ReauthenticationResult =
  | Reauthenticated
  | {
      /** 確かめ直せなかった。 */
      readonly _tag: "Rejected";
    };

const reauthentications = new WeakMap<Reauthenticated, Reauthentication>();

/** 届いた資格情報で、ログイン中の管理者を今のパスキーで確かめ直す。 */
export const reauthenticate = async (
  context: ReauthenticationContext,
  { action, assertion, now }: ReauthenticationRequest,
): Promise<ReauthenticationResult> => {
  const { adminUserId, id: sessionId } = context.session;

  const verified = await verifyLogin({
    db: context.db,
    challenges: context.challenges,
    relyingParty: context.relyingParty,
    credential: assertion,
    purpose: { kind: "reauthentication", sessionId },
    now,
  });

  if (verified._tag !== "Verified") {
    context.logger.write({
      level: "info",
      message: "再認証を断った",
      details: { action, reason: verified, sessionId },
    });

    return { _tag: "Rejected" };
  }

  writeLoginWarnings(context.logger, verified);

  const result: Reauthenticated = { _tag: "Reauthenticated" };

  reauthentications.set(result, {
    sessionId,
    use: {
      id: verified.passkey.id,
      adminUserId,
      publicKey: verified.passkey.publicKey,
      signCount: verified.signCount,
      backedUp: verified.backedUp,
      now,
    },
  });

  return result;
};

/** 再認証付きトランザクションの入力。 */
export type ReauthenticatedTransaction<T> = {
  /** 再認証の結果。 */
  readonly reauthenticated: Reauthenticated;
  /** ロックと再認証記録の後に同じトランザクションで実行する処理。 */
  readonly run: (tx: DatabaseExecutor) => Promise<T>;
};

/** 再認証付きトランザクションの結果。 */
export type ReauthenticatedTransactionResult<T> =
  | ReauthenticationGone
  | {
      /** 再認証を記録したうえで処理を終えた。 */
      readonly _tag: "Completed";
      /** トランザクション内の処理が返した値。 */
      readonly value: T;
    };

/** 再認証を記録するトランザクションの中で処理を実行する。 */
export const withReauthenticatedTransaction = async <T>(
  db: DatabaseExecutor,
  { reauthenticated, run }: ReauthenticatedTransaction<T>,
): Promise<ReauthenticatedTransactionResult<T>> => {
  const payload = reauthentications.get(reauthenticated);

  if (payload === undefined) {
    throw new Error("reauthenticate の結果ではない値が渡された");
  }

  return db.transaction(async (tx) => {
    const recorded = await recordReauthentication(tx, payload);

    if (recorded._tag !== "Recorded") {
      return recorded;
    }

    return { _tag: "Completed", value: await run(tx) };
  });
};
