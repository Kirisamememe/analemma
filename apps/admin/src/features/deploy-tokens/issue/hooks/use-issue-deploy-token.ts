import { useState } from "react";

import { useToast } from "@analemma/ui/primitives/overlays";

import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { toastId } from "@/components/logic/toast-id";
import { issueDeployToken } from "@/features/deploy-tokens/issue/queries/issue-deploy-token";
import { toIssueFailure } from "@/features/deploy-tokens/logic/to-deploy-token-notice";
import { DEPLOY_TOKENS_QUERY_KEY } from "@/features/deploy-tokens/queries/deploy-tokens-query";
import { useTranslate } from "@/i18n/use-translate";

/** 発行したトークン。 */
export type IssuedToken = {
  /** 名前。 */
  readonly name: string;
  /** server が1回だけ返した token。 */
  readonly token: string;
};

/** デプロイ用のトークンを発行する hook に渡す値。 */
type IssueDeployTokenOptions = {
  /** Dialog を閉じる関数。 */
  readonly onClose: () => void;
};

const FAILURE_TOAST_ID = toastId("issue-deploy-token");

/** デプロイ用のトークンを発行し、token を Dialog の state に持つ操作。 */
export const useIssueDeployToken = ({ onClose }: IssueDeployTokenOptions) => {
  const t = useTranslate();
  const toast = useToast();
  const { refresh } = useApiCache();
  const { api, authenticator } = useAppContext();
  const [issued, setIssued] = useState<IssuedToken>(); // token は query client に入れない

  const issuing = useApiMutation({
    send: async (name: string) => {
      const result = await issueDeployToken({ api, authenticator }, name);

      if (result._tag === "Issued") {
        setIssued({ name: result.name, token: result.token });
      }

      return { _tag: result._tag };
    },
    onSuccess: async ({ _tag }) => {
      if (_tag === "Issued") {
        await refresh(DEPLOY_TOKENS_QUERY_KEY);
      } else if (_tag === "ReauthenticationFailed") {
        toast.show({
          id: FAILURE_TOAST_ID,
          tone: "danger",
          message: t(toIssueFailure(_tag)),
        });
      }
    },
    onError: () => {
      toast.show({
        id: FAILURE_TOAST_ID,
        tone: "danger",
        message: t(toIssueFailure("Unexpected")),
      });
    },
  });

  return {
    issued,
    isPending: issuing.isPending,
    issue: (name: string): void => {
      toast.close(FAILURE_TOAST_ID);
      issuing.mutate(name);
    },
    close: (): void => {
      toast.close(FAILURE_TOAST_ID);

      if (issued !== undefined) {
        toast.show({
          tone: "success",
          message: t("deployTokens.issued", { name: issued.name }),
        });
      }

      onClose();
    },
  };
};
