import type { ReactNode } from "react";

import { Cluster } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Notice } from "@analemma/ui/primitives/notice";
import { Text } from "@analemma/ui/typography";

import type { QueryRetry } from "@/api/server-state/server-state";
import { useTranslate } from "@/i18n/use-translate";

type Props = {
  /** 失敗した更新をやり直す操作。 */
  readonly refreshFailure: QueryRetry;
  /** 一覧か定義かの区別。 */
  readonly source: "list" | "definition";
  /** 知らせが消えたときに focus を引き継ぐ関数。 */
  readonly onRestoreFocus?: (() => void) | undefined;
};

/** 前に取得した種類を表示しながら、一覧の更新をやり直す知らせ。 */
export const KindRefreshNotice = ({
  refreshFailure: { isRetrying, retry },
  source,
  onRestoreFocus,
}: Props): ReactNode => {
  const t = useTranslate();

  const message =
    source === "list"
      ? "pageModuleEditor.kindsRefreshFailed"
      : "pageModuleEditor.kindRefreshFailed";

  const restoreOnDismiss = (notice: HTMLDivElement | null) => {
    if (notice === null || onRestoreFocus === undefined) return;

    return () => {
      if (!notice.contains(document.activeElement)) return;

      queueMicrotask(() => {
        if (document.activeElement === document.body) {
          onRestoreFocus();
        }
      });
    };
  };

  return (
    <div ref={restoreOnDismiss}>
      <Notice tone="warning">
        <Cluster align="center" gap={2} justify="between">
          <Text>{t(message)}</Text>
          <Button
            pendingLabel={t("ui.pending")}
            isPending={isRetrying}
            onPress={retry}
          >
            {t("pageModuleEditor.reloadKinds")}
          </Button>
        </Cluster>
      </Notice>
    </div>
  );
};
