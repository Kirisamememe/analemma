/** 値を読み、変わったことを受け取る入れ物。 */
export type ValueStore<T> = {
  /** 今の値。 */
  readonly get: () => T;
  /** 値が変わったときに呼ぶ関数を足し、外す関数を返す。 */
  readonly subscribe: (listener: () => void) => () => void;
};

/** 値の入れ物と、値を書き換えて知らせる関数。 */
export type WritableValue<T> = {
  /** 読む側に渡す入れ物。 */
  readonly store: ValueStore<T>;
  /** 値を書き換え、変わったときだけ知らせる。 */
  readonly set: (next: T) => void;
};

/** 値の入れ物と、値を書き換える関数を作る。 */
export const createValueStore = <T>(initial: T): WritableValue<T> => {
  let value = initial;
  const listeners = new Set<() => void>();

  return {
    store: {
      get: () => value,
      subscribe: (listener) => {
        listeners.add(listener);

        return () => {
          listeners.delete(listener);
        };
      },
    },
    set: (next) => {
      if (Object.is(next, value)) return;

      value = next;

      for (const listener of listeners) listener();
    },
  };
};
