import type { ReactNode } from "react";

import { Skeleton } from "@analemma/ui/primitives/graphics";

import { LoadingState } from "@/components/states/ui/loading-state";
import { useTranslate } from "@/i18n/use-translate";

/** カバーの画像を読んでいる間、カバーの場所に出す skeleton。 */
export const ArticlePreviewCoverLoading = (): ReactNode => {
  const t = useTranslate();

  return (
    <LoadingState label={t("ui.loading")} layout="custom">
      <div className="relative aspect-image w-full overflow-hidden rounded-control">
        <Skeleton shape="media" width="full" />
      </div>
    </LoadingState>
  );
};
