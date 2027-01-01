import { type ReactNode, use } from "react";
import { createPortal } from "react-dom";

import { HStack } from "@analemma/ui/layout";

import { PageBarContext } from "./page-bar-context";

/** 上部のバーに出す操作に渡す値。 */
type Props = {
  /** 画面の全体に掛かる操作(`sm` のボタン)。 */
  children: ReactNode;
};

/** 画面の中身から、上部のバーの右端に操作を出す。 */
export const BarActions = ({ children }: Props): ReactNode => {
  const { actionsSlot } = use(PageBarContext);

  if (actionsSlot === null) return null;

  return createPortal(
    <HStack className="shrink-0" gap={2} wrap={false}>
      {children}
    </HStack>,
    actionsSlot,
  );
};
