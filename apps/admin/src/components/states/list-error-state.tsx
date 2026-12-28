import type { ReactNode } from "react";

import { useQueryFailure } from "@/api/server-state/use-query-failure";
import { ErrorState } from "@/components/states/ui/error-state";

type Props = {
  /** 画面が表示している取得のキー。 */
  readonly keys: readonly (readonly unknown[])[];
  /** 何を読み込めなかったかを伝える見出し。 */
  readonly title: string;
};

/** 一覧を読み込めなかったときに、画面の取得の失敗をまとめて1つだけ知らせ、まとめて取り直せる欄。 */
export const ListErrorState = ({ keys, title }: Props): ReactNode => {
  const failure = useQueryFailure({ keys, scope: "all" });

  return (
    failure && (
      <ErrorState
        isRetrying={failure.isRetrying}
        layout="inline"
        level={2}
        title={title}
        onRetry={failure.retry}
      />
    )
  );
};
