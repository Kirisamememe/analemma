import type { ArticleBackup, BackupWrite } from "@/local-store/article-backups";

/** 最後の入力から、バックアップを書くまでの待ち時間(ミリ秒)。 */
export const BACKUP_DELAY = 5000;

type Options = {
  /** 書く時点の、編集中の内容を読む関数。 */
  readonly read: () => Omit<ArticleBackup, "savedAt">;
  /** バックアップを書く関数。 */
  readonly save: (backup: ArticleBackup) => Promise<BackupWrite>;
  /** 書いた結果を受け取る関数。 */
  readonly onResult?: (result: BackupWrite) => void;
};

/** バックアップを書くタイマー。 */
export type BackupScheduler = {
  /** 入力があったことを知らせ、待ち時間を数え直す。 */
  readonly touch: () => void;
  /** 待っている書き込みをすぐに行い、終わるまで待つ。 */
  readonly flush: () => Promise<void>;
  /** 待っている書き込みを取りやめる。 */
  readonly cancel: () => void;
};

type State = {
  /** 待っているタイマー。 */
  timer: ReturnType<typeof setTimeout> | undefined;
  /** 書き込みの列。 */
  queue: Promise<void>;
};

/** 本文と記事情報の入力から5秒後に、まとめて1回、最新の内容を書く。 */
export const createBackupScheduler = ({
  read,
  save,
  onResult,
}: Options): BackupScheduler => {
  const state: State = { timer: undefined, queue: Promise.resolve() };

  const attempt = async (): Promise<BackupWrite> => {
    try {
      return await save({ ...read(), savedAt: new Date().toISOString() });
    } catch {
      return { _tag: "Failed" };
    }
  };

  const write = (): Promise<void> => {
    const previous = state.queue;

    state.queue = (async () => {
      await previous;

      const result = await attempt();

      onResult?.(result);
    })();

    return state.queue;
  };

  const clear = (): void => {
    clearTimeout(state.timer);
    state.timer = undefined;
  };

  return {
    touch: () => {
      clear();
      state.timer = setTimeout(() => {
        state.timer = undefined;
        void write();
      }, BACKUP_DELAY);
    },
    flush: () => {
      if (state.timer === undefined) {
        return state.queue;
      }

      clear();

      return write();
    },
    cancel: clear,
  };
};
