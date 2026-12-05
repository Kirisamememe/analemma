/** 最初の変更から、保存するまでの待ち時間(ミリ秒)。 */
export const SAVE_DELAY = 5000;

/** 保存を待つタイマー。 */
export type SaveTimer = {
  /** 待ってから関数を呼び、待つのを取りやめる関数を返す。 */
  readonly start: (run: () => void, delay: number) => () => void;
};

type Options = {
  /** 最新の内容を読んで保存する関数。 */
  readonly save: () => Promise<void>;
  /** 保存を待つタイマー。 */
  readonly timer?: SaveTimer;
};

/** 変更をまとめて保存する予定。 */
export type SaveScheduler = {
  /** 変更があったことを知らせる。 */
  readonly touch: () => void;
  /** 待っている保存をすぐに行い、終わるまで待つ。 */
  readonly flush: () => Promise<void>;
  /** 待っている保存を取りやめる。 */
  readonly cancel: () => void;
};

type State = {
  /** 待っている保存を取りやめる関数。 */
  stop: (() => void) | undefined;
  /** 保存の列。 */
  queue: Promise<void>;
};

const BROWSER_TIMER: SaveTimer = {
  start: (run, delay) => {
    const id = setTimeout(run, delay);

    return () => {
      clearTimeout(id);
    };
  },
};

/** 最初の変更から5秒後に、待つ間の変更もまとめて1回、最新の内容を保存する。 */
export const createSaveScheduler = ({
  save,
  timer = BROWSER_TIMER,
}: Options): SaveScheduler => {
  const state: State = { stop: undefined, queue: Promise.resolve() };

  const run = (): Promise<void> => {
    const saved = state.queue.then(save);

    state.queue = saved.catch(() => undefined);

    return saved;
  };

  const clear = (): void => {
    state.stop?.();
    state.stop = undefined;
  };

  return {
    touch: () => {
      if (state.stop !== undefined) return;

      state.stop = timer.start(() => {
        state.stop = undefined;
        run().catch(reportError);
      }, SAVE_DELAY);
    },
    flush: () => {
      if (state.stop === undefined) return state.queue;

      clear();

      return run();
    },
    cancel: clear,
  };
};
