import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { Button } from "@analemma/ui/primitives/button";

import { PanelCard } from "./panel-card";

import { useTranslate } from "@/i18n/use-translate";

/** 公開状態のカードに渡す値。 */
type Props = {
  /** 公開しているか。 */
  published: boolean;
  /** 切り替えられないか。 */
  isDisabled: boolean;
  /** 切り替えのリクエストを送信中か。 */
  isPending?: boolean;
  /** 公開と非公開を切り替える関数。 */
  onToggle?: () => void;
  /** 切り替えの左に置く操作。 */
  action?: ReactNode;
  /** 見出しの下に並べる日時。 */
  children: ReactNode;
};

/** 今の公開状態と、公開と非公開を切り替えるボタンを見出しに置くカード。 */
export const PublicationCard = ({
  published,
  isDisabled,
  isPending = false,
  onToggle,
  action,
  children,
}: Props): ReactNode => {
  const t = useTranslate();

  return (
    <PanelCard
      action={
        <>
          {action}
          <Button
            icon={published ? "eye-off" : "globe"}
            isDisabled={isDisabled}
            isPending={isPending}
            onPress={onToggle}
            pendingLabel={t("ui.pending")}
            size="sm"
          >
            {t(published ? "pageModules.unpublish" : "pageModules.publish")}
          </Button>
        </>
      }
      title={
        <HStack as="span" gap={2} wrap={false}>
          <span
            aria-hidden="true"
            className={merge(
              "size-2 shrink-0 rounded-full bg-current",
              published ? "text-success" : "text-fg-muted",
            )}
          />
          {t(published ? "pageModules.published" : "pageModules.unpublished")}
        </HStack>
      }
    >
      {children}
    </PanelCard>
  );
};
