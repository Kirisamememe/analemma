import type { ReactNode } from "react";

import { useLoadingAnnouncement } from "@analemma/ui/patterns/states/hooks/use-loading-announcement";

/** 読み込み中の通知に渡す値。 */
type Props = {
  /** 読み込んでいる内容を伝える文言。 */
  label: string;
};

/** 読み込み中であることを伝える通知欄。 */
export const LoadingStatus = ({ label }: Props): ReactNode => {
  const ready = useLoadingAnnouncement();

  return (
    <output className="sr-only forced-colors:not-sr-only">
      {ready && label}
    </output>
  );
};
