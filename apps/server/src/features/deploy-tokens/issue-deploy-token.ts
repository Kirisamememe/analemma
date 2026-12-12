import {
  reauthenticate,
  withReauthenticatedTransaction,
} from "@/features/auth/current-session/reauthenticate";
import { issueSecretToken } from "@/features/auth/secret-token/secret-token";
import { insertDeployToken } from "@/features/deploy-tokens/queries/deploy-tokens.query";
import { toDeployTokenSummary } from "@/features/deploy-tokens/to-deploy-token-summary";
import { adminProcedures } from "@/procedures";

/** 今のパスキーで確かめ直してから、デプロイ用のトークンを発行し、1回だけ token を返す procedure。 */
export const issueDeployToken = adminProcedures.deployTokens.issue.handler(
  async ({ context, errors, input }) => {
    const now = context.clock.now();
    const sessionId = context.session.id;

    const reauthenticated = await reauthenticate(context, {
      action: "deployTokens.issue",
      assertion: input.assertion,
      now,
    });

    if (reauthenticated._tag === "Rejected") {
      throw errors.REAUTHENTICATION_FAILED();
    }

    const issued = await issueSecretToken();

    const recorded = await withReauthenticatedTransaction(context.db, {
      reauthenticated,
      run: (tx) =>
        insertDeployToken(tx, {
          id: issued.id,
          secretHash: issued.secretHash,
          name: input.name,
          now,
        }),
    });

    switch (recorded._tag) {
      case "SessionGone":
        throw errors.UNAUTHORIZED();
      case "PasskeyGone":
        throw errors.REAUTHENTICATION_FAILED();
      case "Completed":
        context.logger.write({
          level: "info",
          message: "デプロイ用のトークンを発行した",
          details: { deployTokenId: recorded.value.id, sessionId },
        });

        return { ...toDeployTokenSummary(recorded.value), token: issued.token };
    }
  },
);
