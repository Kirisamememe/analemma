import { memo, type ReactNode, useSyncExternalStore } from "react";

import { TransferProgress } from "./transfer-progress";

import type { UploadValue } from "@/features/images/upload/upload-value";

/** 送信済みの割合の表示に渡す値。 */
type Props = {
  /** 送信試行ごとの、送信済みの割合(%)。 */
  progress: UploadValue<number>;
  /** 送信している画像の名前。 */
  label: string;
};

const UploadProgressContent = ({ progress, label }: Props): ReactNode => {
  const percent = useSyncExternalStore(progress.subscribe, progress.read);

  return <TransferProgress percent={percent} label={label} />;
};

/** 送信試行ごとの、送信済みの割合を購読して、画像の上に示す。 */
export const UploadProgress = memo(UploadProgressContent);
