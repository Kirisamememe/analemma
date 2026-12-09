import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Dialog, useToast } from "@analemma/ui/primitives/overlays";
import { Text } from "@analemma/ui/typography";

import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { toastId } from "@/components/logic/toast-id";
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

const FAILURE_TOAST_ID = toastId("revoke-deploy-token");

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
    <Dialog
      isOpen={isOpen}
      isPending={revoking.isPending}
      onOpenChange={(open) => {
        if (!open) {
          close();
        }
      }}
      title={t("deployTokens.revokeTitle", { name: token.name })}
    >
      <Text>{t("deployTokens.revokeDescription")}</Text>
      <HStack gap={2} justify="end">
        <Button isDisabled={revoking.isPending} onPress={close}>
          {t("deployTokens.cancel")}
        </Button>
        <Button
          pendingLabel={t("ui.pending")}
          isPending={revoking.isPending}
          onPress={() => {
            toast.close(FAILURE_TOAST_ID);
            revoking.mutate();
          }}
          tone="danger"
        >
          {t("deployTokens.revoke")}
        </Button>
      </HStack>
    </Dialog>
  );
};
