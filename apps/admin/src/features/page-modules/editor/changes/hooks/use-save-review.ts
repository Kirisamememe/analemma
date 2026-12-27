import { useState } from "react";

import type { ChangedField, ValuePair } from "../logic/changes";

/** 保存の前に確かめる内容。 */
export type ReviewedChanges = ValuePair & {
  /** 変えたフィールド。 */
  readonly changes: readonly ChangedField[];
};

/** 保存の確認の状態。 */
export type SaveReviewState = {
  /** 閉じているか、答えを待っているか、保存を送っているか。 */
  readonly _tag: "Closed" | "Asking" | "Sending";
  /** 最後に見せた内容。 */
  readonly reviewed: ReviewedChanges | undefined;
};

/** 保存の前に変更を見せ、答えを待つ store。 */
export type SaveReview = {
  /** 状態を返す。 */
  readonly getState: () => SaveReviewState;
  /** 答えを待っているかを返す。 */
  readonly isAsking: () => boolean;
  /** 状態の変化を購読する。 */
  readonly subscribe: (listener: () => void) => () => void;
  /** 変更を見せ、保存するかの答えを待つ。 */
  readonly ask: (reviewed: ReviewedChanges) => Promise<boolean>;
  /** 答えを伝える。 */
  readonly answer: (isConfirmed: boolean) => void;
  /** 閉じ、Dialog が画面から消えるまで待つ。 */
  readonly close: () => Promise<void>;
  /** Dialog の中身の要素を受け取る ref callback。 */
  readonly attach: (content: HTMLElement | null) => (() => void) | undefined;
};

const createSaveReview = (): SaveReview => {
  const listeners = new Set<() => void>();
  let state: SaveReviewState = { _tag: "Closed", reviewed: undefined };
  let asked: PromiseWithResolvers<boolean> | undefined;
  let closing: PromiseWithResolvers<undefined> | undefined;
  let isShown = false;

  const move = (tag: SaveReviewState["_tag"]): void => {
    state = { ...state, _tag: tag };

    for (const listener of listeners) {
      listener();
    }
  };

  const close = async (): Promise<void> => {
    move("Closed");

    if (!isShown) return;

    closing = Promise.withResolvers();
    await closing.promise;
  };

  return {
    getState: () => state,
    isAsking: () => state._tag === "Asking",
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    ask: async (reviewed) => {
      asked = Promise.withResolvers();
      state = { ...state, reviewed };
      move("Asking");

      const isConfirmed = await asked.promise;

      if (isConfirmed) move("Sending");
      else await close();

      return isConfirmed;
    },
    answer: (isConfirmed) => {
      if (state._tag === "Asking") asked?.resolve(isConfirmed);
    },
    close,
    attach: (content) => {
      if (content === null) return undefined;

      isShown = true;

      return () => {
        isShown = false;
        closing?.resolve(undefined);
      };
    },
  };
};

/** 保存の前に変更を見せて確かめる store を作る。 */
export const useSaveReview = (): SaveReview => {
  const [review] = useState(createSaveReview);

  return review;
};
