import { type ReactNode, useState } from "react";

import { VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";
import { FocusScope } from "@analemma/ui/primitives/overlays";
import { Heading } from "@analemma/ui/typography";

import { ActionList } from "@/components/action-list/ui/action-list";
import { DeployTokenList } from "@/features/deploy-tokens/deploy-token-list";
import { IssueDeployTokenDialog } from "@/features/deploy-tokens/issue/issue-deploy-token-dialog";
import type { DeployTokenSummary } from "@/features/deploy-tokens/queries/deploy-tokens-query";
import { RevokeDeployTokenDialog } from "@/features/deploy-tokens/revoke-deploy-token-dialog";
import { useTranslate } from "@/i18n/use-translate";

type DeployTokenDialog = "issue" | "revoke";

/** デプロイ用のトークンの一覧と、発行・取り消しの操作。 */
export const DeployTokensSection = (): ReactNode => {
  const t = useTranslate();
  const [openDialog, setOpenDialog] = useState<DeployTokenDialog>();
  const [openCount, setOpenCount] = useState(0); // Dialog の key。開くたびに作り直す
  const [token, setToken] = useState<DeployTokenSummary>(); // 閉じても持ち、閉じる animation の間も出す

  const open = (dialog: DeployTokenDialog): void => {
    setOpenDialog(dialog);
    setOpenCount((count) => count + 1);
  };

  const close = (): void => {
    setOpenDialog(undefined);
  };

  return (
    <FocusScope>
      <VStack as="section" gap={4}>
        <Heading level={2}>{t("deployTokens.listTitle")}</Heading>
        <ActionList as="div">
          <Button
            size="row"
            tone="dashed"
            onPress={() => {
              open("issue");
            }}
          >
            <Icon name="plus" />
            {t("deployTokens.issue")}
          </Button>
          <DeployTokenList
            onRevoke={(selected) => {
              setToken(selected);
              open("revoke");
            }}
          />
        </ActionList>
        <IssueDeployTokenDialog
          isOpen={openDialog === "issue"}
          key={`issue-${openCount}`}
          onClose={close}
        />
        {token !== undefined && (
          <RevokeDeployTokenDialog
            isOpen={openDialog === "revoke"}
            key={`revoke-${openCount}`}
            onClose={close}
            token={token}
          />
        )}
      </VStack>
    </FocusScope>
  );
};
