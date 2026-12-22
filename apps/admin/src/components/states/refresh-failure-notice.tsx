import type { ReactNode } from "react";

import { useRefreshFailure } from "@/api/server-state/use-refresh-failure";
import { RefreshNotice } from "@/components/states/ui/refresh-notice";

type Props = {
  /** 画面が表示している取得のキー。 */
  readonly keys: readonly (readonly unknown[])[];
  /** 知らせが消えたときに focus を引き継ぐ関数。 */
  readonly onRestoreFocus: () => void;
};

/** 画面の取得のどれかを取り直せなかったときだけ、まとめて1つの知らせを出す。 */
export const RefreshFailureNotice = ({
  keys,
  onRestoreFocus,
}: Props): ReactNode => {
  const failure = useRefreshFailure(keys);

  return (
    failure && (
      <RefreshNotice
        isRetrying={failure.isRetrying}
        onRetry={failure.retry}
        onRestoreFocus={onRestoreFocus}
      />
    )
  );
};
