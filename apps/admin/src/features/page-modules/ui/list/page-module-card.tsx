import { type ReactNode, useState } from "react";

import { HStack, VStack } from "@analemma/ui/layout";
import { Badge } from "@analemma/ui/primitives/badge";
import { Link } from "@analemma/ui/primitives/navigation";
import {
  ActionMenu,
  type ActionMenuItem,
} from "@analemma/ui/primitives/overlays";
import { Text } from "@analemma/ui/typography";

import { PageModuleCardFrame } from "./page-module-card-frame";

import { formatShortDateTime } from "@/i18n/format-date-time";
import { useLocale, useTranslate } from "@/i18n/use-translate";

type Props = {
  /** タイトル。 */
  title: string;
  /** 編集の画面の行き先。 */
  href: string;
  /** 公開しているか。 */
  published: boolean;
  /** 最終更新日時の前に出す、種類のラベル。 */
  detail: string;
  /** 最終更新日時(ISO 8601)。 */
  updatedAt: string;
  /** 公開状態の変更を送っているか。 */
  isPending: boolean;
  /** 公開と非公開を切り替える関数。 */
  onTogglePublication: () => void;
};

/** 全体を押すと編集の画面を開く、ページモジュールのカード。 */
export const PageModuleCard = ({
  title,
  href,
  published,
  detail,
  updatedAt,
  isPending,
  onTogglePublication,
}: Props): ReactNode => {
  const t = useTranslate();
  const locale = useLocale();
  const [now] = useState(() => new Date());

  const actions: readonly ActionMenuItem<"toggle">[] = [
    published
      ? { id: "toggle", label: t("pageModules.unpublish"), icon: "eye-off" }
      : { id: "toggle", label: t("pageModules.publish"), icon: "globe" },
  ];

  return (
    <PageModuleCardFrame>
      <VStack className="grow" gap={0.5}>
        <HStack gap={2} wrap={false}>
          <Link href={href} variant="stretched">
            <Text as="span" truncate variant="label">
              {title}
            </Text>
          </Link>
          {!published && (
            <Badge className="whitespace-nowrap" tone="neutral">
              {t("pageModules.unpublished")}
            </Badge>
          )}
        </HStack>
        <HStack gap={0} wrap={false}>
          <Text as="span" tone="muted" truncate variant="caption">
            {detail}
          </Text>
          <Text
            as="span"
            className="shrink-0 whitespace-pre"
            tone="muted"
            variant="caption"
          >
            {t("pageModules.updated", {
              updated: formatShortDateTime(locale, { iso: updatedAt, now }),
            })}
          </Text>
        </HStack>
      </VStack>
      <ActionMenu
        className="relative shrink-0 text-fg-muted"
        isPending={isPending}
        items={actions}
        label={t("pageModules.actions", { title })}
        pendingLabel={t("ui.pending")}
        onAction={onTogglePublication}
      />
    </PageModuleCardFrame>
  );
};
