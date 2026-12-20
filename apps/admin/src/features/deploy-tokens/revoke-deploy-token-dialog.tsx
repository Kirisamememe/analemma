import type { ReactNode } from "react";

import { useToast } from "@analemma/ui/primitives/overlays";

import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { ConfirmDialog } from "@/components/confirm-dialog/ui/confirm-dialog";
import { toRevokeFailure } from "@/features/deploy-tokens/logic/to-deploy-token-notice";
import {
  DEPLOY_TOKENS_QUERY_KEY,
  type DeployTokenSummary,
} from "@/features/deploy-tokens/queries/deploy-tokens-query";
import { revokeDeployToken } from "@/features/deploy-tokens/queries/revoke-deploy-token";
import { useTranslate } from "@/i18n/use-translate";

/** デプロイ用のトークンを取り消す Dialog に渡す値。 */
type Props = {
  /** 開いているか。 */
  isOpen: boolean;
  /** 取り消すトークン。 */
  token: DeployTokenSummary;
  /** 閉じる関数。 */
  onClose: () => void;
};

const FAILURE_TOAST_ID = "revoke-deploy-token";

/** 名前を見せて確かめてから、デプロイ用のトークンを取り消す Dialog。 */
export const RevokeDeployTokenDialog = ({
  isOpen,
  token,
  onClose,
}: Props): ReactNode => {
  const t = useTranslate();
  const toast = useToast();

  const close = (): void => {
    toast.close(FAILURE_TOAST_ID);
    onClose();
  };

  const { refresh } = useApiCache();
  const { api } = useAppContext();

  const revoking = useApiMutation({
    send: () => revokeDeployToken(api, token.id),
    onSuccess: async ({ _tag }) => {
      await refresh(DEPLOY_TOKENS_QUERY_KEY);

      if (_tag === "Revoked") {
        onClose();
        toast.show({
          tone: "success",
          message: t("deployTokens.revoked", { name: token.name }),
        });
      } else {
        toast.show({
          id: FAILURE_TOAST_ID,
          tone: "danger",
          message: t(toRevokeFailure(_tag)),
        });
      }
    },
    onError: () => {
      toast.show({
        id: FAILURE_TOAST_ID,
        tone: "danger",
        message: t(toRevokeFailure("Unexpected")),
      });
    },
  });

  return (
    <ConfirmDialog
      confirmLabel={t("deployTokens.revoke")}
      description={t("deployTokens.revokeDescription")}
      isOpen={isOpen}
      isPending={revoking.isPending}
      onCancel={close}
      onConfirm={() => {
        toast.close(FAILURE_TOAST_ID);
        revoking.mutate();
      }}
      title={t("deployTokens.revokeTitle", { name: token.name })}
    />
  );
};
