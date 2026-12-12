import { ARTICLE_BACKUPS } from "@/features/articles/saving/article-backup";

/** ブラウザに残した記事の書きかけを読む query のキー。 */
export const articleBackupQueryKey = (id: string) =>
  ["local", ARTICLE_BACKUPS.name, id] as const;
