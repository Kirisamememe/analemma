import { flushSync } from "react-dom";

const runListTransition = (update: () => void): void => {
  document.startViewTransition({
    types: ["list-move"],
    update: () => {
      flushSync(update);
    },
  });
};

/** 一覧の要素の移動を View Transitions で滑らかに描く関数を返す。 */
export const useListTransition = () => runListTransition;
