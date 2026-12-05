import { Dexie } from "dexie";
import { z } from "zod";

const backupSchema = z.object({
  articleId: z.string(),
  savedAt: z.string(),
  body: z.string(),
  title: z.string(),
  slug: z.string(),
  datetime: z.string(),
  coverImageId: z.string().nullable(),
  summary: z.string(),
  tagIds: z.array(z.string()),
});

/** ブラウザに残す、記事の編集中の内容。 */
export type ArticleBackup = z.output<typeof backupSchema>;

/** バックアップを書いた結果。 */
export type BackupWrite =
  | {
      /** 書けた結果。 */
      readonly _tag: "Saved";
      /** 書いた日時。 */
      readonly savedAt: string;
    }
  | {
      /** 書けなかった結果。 */
      readonly _tag: "Failed";
    };

/** バックアップを読んだ結果。 */
export type BackupRead =
  | {
      /** 見つかった結果。 */
      readonly _tag: "Found";
      /** 読んだバックアップ。 */
      readonly backup: ArticleBackup;
    }
  | {
      /** まだ無い結果。 */
      readonly _tag: "Missing";
    }
  | {
      /** 読めなかった結果。 */
      readonly _tag: "Failed";
    };

/** 記事ごとのバックアップを読み書きするもの。 */
export type ArticleBackups = {
  /** 記事のバックアップを、前の内容に置き換えて書く。 */
  readonly save: (backup: ArticleBackup) => Promise<BackupWrite>;
  /** 記事のバックアップを読む。 */
  readonly load: (articleId: string) => Promise<BackupRead>;
};

type Storage = ConstructorParameters<typeof Dexie>[1];

const TABLE = "articleBackups";

/** 記事のバックアップを IndexedDB に置く。 */
export const createArticleBackups = (storage: Storage = {}): ArticleBackups => {
  const db = new Dexie("analemma-admin", storage);

  db.version(1).stores({ [TABLE]: "articleId" });

  const table = db.table<unknown, string>(TABLE);

  return {
    save: async (backup) => {
      try {
        await table.put(backup);

        return { _tag: "Saved", savedAt: backup.savedAt };
      } catch {
        return { _tag: "Failed" };
      }
    },
    load: async (articleId) => {
      try {
        const stored = await table.get(articleId);

        if (stored === undefined) {
          return { _tag: "Missing" };
        }

        const parsed = backupSchema.safeParse(stored);

        return parsed.success
          ? { _tag: "Found", backup: parsed.data }
          : { _tag: "Failed" };
      } catch {
        return { _tag: "Failed" };
      }
    },
  };
};
