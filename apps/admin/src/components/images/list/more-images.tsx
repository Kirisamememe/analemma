import type { ReactNode } from "react";

import { Center } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";

import type { NextPage } from "@/api/server-state/use-api-infinite-query";
import { ErrorState } from "@/components/states/ui/error-state";
import { useTranslate } from "@/i18n/use-translate";

/** 続きを読む操作に渡す値。 */
type Props = {
  /** 続きのページの状態。 */
  next: NextPage;
};

/** 続きの画像を読む操作と、読めなかったときの知らせ。 */
export const MoreImages = ({ next }: Props): ReactNode => {
  const t = useTranslate();

  if (next._tag === "None") return null;

  if (next._tag === "Failed") {
    return (
      <ErrorState
        isRetrying={next.isRetrying}
        layout="inline"
        level={2}
        onRetry={next.retry}
        title={t("images.moreFailed")}
      />
    );
  }

  return (
    <Center>
      <Button
        pendingLabel={t("ui.pending")}
        isPending={next.isLoading}
        onPress={next.load}
      >
        {t("images.loadMore")}
      </Button>
    </Center>
  );
};
