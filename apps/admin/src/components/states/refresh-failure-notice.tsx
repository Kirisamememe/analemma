import type { ReactNode } from "react";

import { useQueryFailure } from "@/api/server-state/use-query-failure";
import { RefreshNotice } from "@/components/states/ui/refresh-notice";

type Props = {
  /** 画面が表示している取得のキー。 */
  readonly keys: readonly (readonly unknown[])[];
};

/** 画面の取得のどれかを取り直せなかったときだけ、まとめて1つの知らせを出す。 */
export const RefreshFailureNotice = ({ keys }: Props): ReactNode => {
  const failure = useQueryFailure({ keys, scope: "refresh" });

  return (
    failure && (
      <RefreshNotice isRetrying={failure.isRetrying} onRetry={failure.retry} />
    )
  );
};
