import { memo, type ReactNode, useSyncExternalStore } from "react";

import { TransferProgress } from "./transfer-progress";

import type { UploadValue } from "@/features/images/upload/upload-value";

/** 送信中の画像の転送率に渡す値。 */
type UploadProgressProps = {
  /** 送信試行ごとの転送率。 */
  progress: UploadValue<number>;
  /** 送信している画像の名前。 */
  label: string;
};

const UploadProgressContent = ({
  progress,
  label,
}: UploadProgressProps): ReactNode => {
  const percent = useSyncExternalStore(progress.subscribe, progress.read);

  return <TransferProgress percent={percent} label={label} />;
};

/** 送信の試行ごとの転送率を購読して、画像の上に示す。 */
export const UploadProgress = memo(UploadProgressContent);
