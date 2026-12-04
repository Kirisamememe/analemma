import { type ReactNode, useState } from "react";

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

type BlockingStatusProviderProps = {
  /** 今の画面を見分けるキー(画面遷移をまたぐかどうかの判定に使う)。 */
  readonly locationKey?: string | undefined;
  /** 表示中に操作を止める画面の全体。 */
  readonly children: ReactNode;
};

/** 送信中に画面全体の操作を止め、必要に応じて次の1回の画面遷移をまたいで結果の Dialog を出し続ける。 */
export const BlockingStatusProvider = ({
  locationKey,
  children,
}: BlockingStatusProviderProps): ReactNode => {
  const t = useTranslate();
  const [status, setStatus] = useState<BlockingStatus>();
  const [previousLocation, setPreviousLocation] = useState(locationKey);

  if (previousLocation !== locationKey) {
    setPreviousLocation(locationKey);

    if (status !== undefined) {
      setStatus(statusAfterNavigation(status));
    }
  }

  const [controller] = useState<BlockingStatusController>(() => ({
    show: (next) => {
      setStatus(next);
    },
    clear: () => {
      setStatus(undefined);
    },
  }));

  const close = (isOpen: boolean): void => {
    if (isOpen || status === undefined || status.status === "pending") return;

    const afterClose = status.onClose;

    setStatus(undefined);
    afterClose?.();
  };

  return (
    <BlockingStatusContext value={controller}>
      <div inert={status !== undefined}>{children}</div>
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
