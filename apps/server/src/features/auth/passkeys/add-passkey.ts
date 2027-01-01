import {
  reauthenticate,
  withReauthenticatedTransaction,
} from "@/features/auth/current-session/reauthenticate";
import { toPasskeySummary } from "@/features/auth/passkeys/to-passkey-summary";
import { insertPasskey } from "@/features/auth/registration/queries/insert-passkey.query";
import { REGISTRATION_ERRORS } from "@/features/auth/registration/registration-errors";
import { verifyPasskeyRegistration } from "@/features/auth/registration/verify-passkey-registration";
import { adminProcedures } from "@/procedures";

/** 今のパスキーで確かめ直してから、管理者のパスキーを追加する procedure。 */
export const addPasskey = adminProcedures.passkeys.register.handler(
  async ({ context, errors, input }) => {
    const now = context.clock.now();
    const { adminUserId, id: sessionId } = context.session;

    const reauthenticated = await reauthenticate(context, {
      action: "passkeys.register",
      assertion: input.assertion,
      now,
    });

    if (reauthenticated._tag === "Rejected") {
      throw errors.REAUTHENTICATION_FAILED();
    }

    const verified = await verifyPasskeyRegistration({
      challenges: context.challenges,
      relyingParty: context.relyingParty,
      credential: input.credential,
      purpose: { kind: "addition", sessionId },
      now,
    });

    if (verified._tag !== "Verified") {
      context.logger.write({
        level: "info",
        message: "パスキーの追加を断った",
        details: { reason: verified, sessionId },
      });

      throw errors[REGISTRATION_ERRORS[verified._tag]]();
    }

    const added = await withReauthenticatedTransaction(context.db, {
      reauthenticated,
      run: (tx) =>
        insertPasskey(tx, {
          passkey: verified.passkey,
          adminUserId,
          name: input.name,
          now,
        }),
    });

    switch (added._tag) {
      case "SessionGone":
        throw errors.UNAUTHORIZED();
      case "PasskeyGone":
        throw errors.REAUTHENTICATION_FAILED();
      case "Completed":
        switch (added.value._tag) {
          case "Duplicate":
            throw errors.DUPLICATE_CREDENTIAL();
          case "Inserted":
            context.logger.write({
              level: "info",
              message: "パスキーを追加した",
              details: { passkeyId: added.value.row.id, sessionId },
            });

            return toPasskeySummary(added.value.row);
        }
    }
  },
);
