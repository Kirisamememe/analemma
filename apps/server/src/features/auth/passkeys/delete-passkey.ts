import {
  reauthenticate,
  withReauthenticatedTransaction,
} from "@/features/auth/current-session/reauthenticate";
import { deletePasskey as deletePasskeyRow } from "@/features/auth/passkeys/queries/delete-passkey.query";
import { adminProcedures } from "@/procedures";

/** 再認証の後で、最後の1つでないパスキーを削除し、ほかのセッションからログアウトさせる procedure。 */
export const deletePasskey = adminProcedures.passkeys.delete.handler(
  async ({ context, errors, input }) => {
    const now = context.clock.now();
    const { adminUserId, id: sessionId } = context.session;

    const reauthenticated = await reauthenticate(context, {
      action: "passkeys.delete",
      assertion: input.assertion,
      now,
    });

    if (reauthenticated._tag === "Rejected") {
      throw errors.REAUTHENTICATION_FAILED();
    }

    const deleted = await withReauthenticatedTransaction(context.db, {
      reauthenticated,
      run: (tx) =>
        deletePasskeyRow(tx, {
          id: input.id,
          adminUserId,
          currentSessionId: sessionId,
        }),
    });

    switch (deleted._tag) {
      case "SessionGone":
        throw errors.UNAUTHORIZED();
      case "PasskeyGone":
        throw errors.REAUTHENTICATION_FAILED();
      case "Completed":
        switch (deleted.value._tag) {
          case "NotFound":
            throw errors.NOT_FOUND();
          case "LastPasskey":
            throw errors.LAST_PASSKEY();
          case "Deleted":
            context.logger.write({
              level: "info",
              message: "パスキーを削除した",
              details: {
                passkeyId: input.id,
                sessionId,
                loggedOut: deleted.value.loggedOut,
              },
            });
        }
    }
  },
);
