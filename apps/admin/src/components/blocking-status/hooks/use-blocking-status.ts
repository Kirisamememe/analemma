import { useContext } from "react";

import {
  BlockingStatusContext,
  type BlockingStatusController,
} from "./blocking-status-context";

/** 画面全体の操作を止める StatusDialog を操作する窓口を返す。 */
export const useBlockingStatus = (): BlockingStatusController =>
  useContext(BlockingStatusContext);
