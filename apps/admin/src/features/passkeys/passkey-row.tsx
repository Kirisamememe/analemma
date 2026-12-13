import type { ReactNode } from "react";

import { HStack, VStack } from "@analemma/ui/layout";
import { Badge } from "@analemma/ui/primitives/badge";
import { Button } from "@analemma/ui/primitives/button";
import { Text } from "@analemma/ui/typography";

import type { ApiOutputs } from "@/api/api-types";
import { ActionListRow } from "@/components/action-list/ui/action-list-row";
import { formatDateTime } from "@/i18n/format-date-time";
import { useLocale, useTranslate } from "@/i18n/use-translate";

/** 一覧に出す、1つのパスキー。 */
export type PasskeySummary =
  ApiOutputs["admin"]["passkeys"]["list"]["passkeys"][number];

/** パスキーの行に渡す値。 */
type Props = {
  /** 行に出すパスキー。 */
  passkey: PasskeySummary;
  /** 名前の変更を始める関数。 */
  onRename: (passkey: PasskeySummary) => void;
  /** 削除を始める関数。 */
  onDelete: (passkey: PasskeySummary) => void;
};

/** パスキー1つの、名前・日時と、名前の変更・削除の操作。 */
export const PasskeyRow = ({
  passkey,
  onRename,
  onDelete,
}: Props): ReactNode => {
  const t = useTranslate();
  const locale = useLocale();

  return (
    <ActionListRow as="li">
      <VStack gap={1}>
        <HStack gap={2}>
          <Text as="span" variant="label">
            {passkey.name}
          </Text>
          {passkey.backedUp && (
            <Badge tone="neutral">{t("passkeys.synced")}</Badge>
          )}
        </HStack>
        <Text tone="muted" variant="caption">
          {t("passkeys.dates", {
            created: formatDateTime(locale, passkey.createdAt),
            lastUsed: formatDateTime(locale, passkey.lastUsedAt),
          })}
        </Text>
      </VStack>
      <HStack gap={2}>
        <Button
          aria-label={t("passkeys.renamePasskey", { name: passkey.name })}
          onPress={() => {
            onRename(passkey);
          }}
          size="sm"
        >
          {t("passkeys.rename")}
        </Button>
        <Button
          aria-label={t("passkeys.deletePasskey", { name: passkey.name })}
          onPress={() => {
            onDelete(passkey);
          }}
          size="sm"
          tone="danger"
        >
          {t("passkeys.delete")}
        </Button>
      </HStack>
    </ActionListRow>
  );
};
