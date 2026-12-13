import { useState } from "react";

import { useApiCache } from "@/api/server-state/server-state";
import { articleBackupQueryKey } from "@/features/articles/editor/logic/article-backup-query-key";
import { articleQueryKey } from "@/features/articles/queries/article-query";

/** 編集の画面を、最新の記事と書きかけで開き直す操作。 */
export type ArticleReopening = {
  /** 開き直した回数(編集の画面を作り直す key)。 */
  readonly count: number;
  /** 記事とブラウザの書きかけを読み直し、読み終えてから編集の画面を作り直す。 */
  readonly reopen: () => void;
};

/** 保存を断られた編集の画面を、最新の記事と書きかけで開き直す操作を返す。 */
export const useArticleReopening = (id: string): ArticleReopening => {
  const { refresh } = useApiCache();
  const [count, setCount] = useState(0);

  const reopen = async (): Promise<void> => {
    await Promise.all([
      refresh(articleQueryKey(id)),
      refresh(articleBackupQueryKey(id)),
    ]); // 読み終える前に作り直すと、古い記事で開き、次の保存でまた断られる
    setCount((current) => current + 1);
  };

  return {
    count,
    reopen: () => {
      void reopen();
    },
  };
};
