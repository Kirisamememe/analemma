import { createContext } from "react";

import type { BlockingStatus } from "../logic/blocking-status";

/** 画面全体の操作を止めて StatusDialog を出し入れする窓口。 */
export type BlockingStatusController = {
  /** 進行中または完了の StatusDialog を出す。 */
  readonly show: (status: BlockingStatus) => void;
  /** StatusDialog を閉じて操作の停止を外す。 */
  readonly clear: () => void;
};

export const BlockingStatusContext = createContext<BlockingStatusController>({
  show: () => {
    throw new Error("画面全体の操作を止める Provider がありません。");
  },
  clear: () => {
    throw new Error("画面全体の操作を止める Provider がありません。");
  },
});
