import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { articleBackupQueryKey } from "@/features/articles/editor/logic/article-backup-query-key";
import {
  ARTICLE_BACKUPS,
  type ArticleBackup,
} from "@/features/articles/saving/article-backup";
import type { LocalRead } from "@/local-store/local-table";

const FAILED = { _tag: "Failed" } as const;

/** ブラウザに残した記事の書きかけを読む。 */
export const useArticleBackup = (
  id: string,
): LocalRead<ArticleBackup> | undefined => {
  const { localDatabase } = useAppContext();

  const query = useApiQuery({
    key: articleBackupQueryKey(id),
    load: () => localDatabase.table(ARTICLE_BACKUPS).load(id),
  });

  if (query._tag === "Loading") return undefined;

  return query._tag === "Loaded" ? query.data : FAILED;
};
