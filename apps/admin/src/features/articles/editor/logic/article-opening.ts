import type { ArticleContent } from "@/features/articles/logic/article-content";
import type { ArticleDetail } from "@/features/articles/queries/article-query";
import type { ArticleBackup } from "@/features/articles/saving/article-backup";
import type { LocalRead } from "@/local-store/local-table";

/** 編集の画面を開くときに出す内容。 */
export type ArticleOpening = {
  /** エディタと記事情報の欄に出す内容。 */
  readonly content: ArticleContent;
  /** 再開した書きかけを、ブラウザに残した日時。 */
  readonly restoredAt: string | null;
  /** ブラウザに残っていた書きかけを書いた日時(無いか読めなければ null)。 */
  readonly backupSavedAt: string | null;
};

/** server の記事と同じ版を元にした書きかけがあれば書きかけから再開し、無いか古ければ server の記事を開く。 */
export const openArticle = (
  article: ArticleDetail,
  backup: LocalRead<ArticleBackup>,
): ArticleOpening => {
  if (backup._tag !== "Found") {
    return { content: article, restoredAt: null, backupSavedAt: null };
  }

  const { value, savedAt } = backup;

  return value.updatedAt === article.updatedAt
    ? { content: value, restoredAt: savedAt, backupSavedAt: savedAt }
    : { content: article, restoredAt: null, backupSavedAt: savedAt }; // 古い書きかけも、次の保存で置き換えるために書いた日時を返す
};
