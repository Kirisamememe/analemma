/** 書きかけの保存先。 */
export type SavePlace = "server" | "browser";

/** 保存の進み具合。 */
export type SavePhase = "Idle" | "Saving" | "Saved" | "Failed";

/** 保存の状態。 */
export type SaveStatus = {
  /** 保存の進み具合。 */
  readonly phase: SavePhase;
  /** 保存先か、開いた記事がある場所。 */
  readonly place: SavePlace;
  /** 最後に保存できた日時か、開いた記事の最終更新日時(無ければ null)。 */
  readonly lastSavedAt: string | null;
};

/** 保存の状態を持ち、変わったら知らせる入れ物。 */
export type SaveStatusStore = {
  /** 今の状態を返す。 */
  readonly get: () => SaveStatus;
  /** 変わったときに呼ぶ関数を足し、外す関数を返す。 */
  readonly subscribe: (listener: () => void) => () => void;
};

/** 状態を書き換えられる、保存の状態の入れ物。 */
export type WritableSaveStatusStore = SaveStatusStore & {
  /** 状態を書き換えて知らせる。 */
  readonly set: (next: SaveStatus) => void;
};

/** 保存の状態の入れ物を作る。 */
export const createSaveStatusStore = (
  initial: SaveStatus,
): WritableSaveStatusStore => {
  let current = initial;
  const listeners = new Set<() => void>();

  return {
    get: () => current,
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    set: (next) => {
      current = next;

      for (const listener of listeners) listener();
    },
  };
};
