import type { LocalWrite } from "@/local-store/local-table";

/** 最初の入力から、バックアップを書くまでの待ち時間(ミリ秒)。 */
export const BACKUP_DELAY = 5000;

type Options<Value> = {
  /** 書く時点の、編集中の内容を読む関数。 */
  readonly read: () => Value;
  /** バックアップを書く関数。 */
  readonly save: (value: Value) => Promise<LocalWrite>;
  /** 書いた結果を受け取る関数。 */
  readonly onResult?: (result: LocalWrite) => void;
};

/** バックアップを書くタイマー。 */
export type BackupScheduler = {
  /** 入力があったことを知らせる。 */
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

/** 入力から5秒後に、待つ間の入力もまとめて1回、最新の内容を書く。 */
export const createBackupScheduler = <Value>({
  read,
  save,
  onResult,
}: Options<Value>): BackupScheduler => {
  const state: State = { timer: undefined, queue: Promise.resolve() };

  const attempt = async (): Promise<LocalWrite> => {
    try {
      return await save(read());
    } catch {
      return { _tag: "Failed" };
    }
  };

  const run = async (): Promise<void> => {
    const result = await attempt();

    onResult?.(result);
  };

  const write = (): Promise<void> => {
    const written = state.queue.then(run);

    state.queue = written.catch(() => undefined);

    return written;
  };

  const clear = (): void => {
    clearTimeout(state.timer);
    state.timer = undefined;
  };

  return {
    touch: () => {
      if (state.timer !== undefined) return;

      state.timer = setTimeout(() => {
        state.timer = undefined;
        void write();
      }, BACKUP_DELAY);
    },
    flush: () => {
      if (state.timer === undefined) return state.queue;

      clear();

      return write();
    },
    cancel: clear,
  };
};
