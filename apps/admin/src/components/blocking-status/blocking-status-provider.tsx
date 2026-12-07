import { type ReactNode, useState } from "react";

import { InertScope } from "@analemma/ui/primitives/inert-scope";
import { StatusDialog } from "@analemma/ui/primitives/overlays";

import {
  BlockingStatusContext,
  type BlockingStatusController,
} from "./hooks/blocking-status-context";
import {
  type BlockingStatus,
  statusAfterNavigation,
} from "./logic/blocking-status";

import { useTranslate } from "@/i18n/use-translate";

type Props = {
  /** 今の画面を見分けるキー(画面遷移をまたぐかどうかの判定に使う)。 */
  readonly locationKey?: string | undefined;
  /** 表示中に操作を止める画面の全体。 */
  readonly children: ReactNode;
};

/** 進行中または完了の StatusDialog を出し、表示中は画面全体の操作を止める Provider。 */
export const BlockingStatusProvider = ({
  locationKey,
  children,
}: Props): ReactNode => {
  const t = useTranslate();
  const [status, setStatus] = useState<BlockingStatus>();
  const [previousLocation, setPreviousLocation] = useState(locationKey);

  if (previousLocation !== locationKey) {
    setPreviousLocation(locationKey);

    if (status !== undefined) {
      setStatus(statusAfterNavigation(status));
    }
  }

  const [controller] = useState<BlockingStatusController>(() => {
    const targets: Array<() => boolean> = [];

    return {
      show: (next) => {
        setStatus(next);
      },
      clear: () => {
        setStatus(undefined);
      },
      registerFocusTarget: (focus) => {
        targets.push(focus);

        return () => {
          const index = targets.lastIndexOf(focus);

          if (index !== -1) targets.splice(index, 1);
        };
      },
      focusTarget: () => {
        for (let index = targets.length - 1; index >= 0; index -= 1) {
          if (targets[index]?.() === true) return;
        }
      },
    };
  });

  const close = (isOpen: boolean): void => {
    if (isOpen || status === undefined || status.status === "pending") return;

    const afterClose = status.onClose;

    setStatus(undefined);
    afterClose?.();
  };

  return (
    <BlockingStatusContext value={controller}>
      <InertScope inert={status !== undefined}>{children}</InertScope>
      {status !== undefined && (
        <StatusDialog
          closeLabel={t("ui.close")}
          isOpen
          title={status.title}
          status={status.status}
          onOpenChange={close}
        />
      )}
    </BlockingStatusContext>
  );
};
