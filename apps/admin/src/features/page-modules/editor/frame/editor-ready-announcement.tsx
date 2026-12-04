import type { ReactNode } from "react";

/** フォームの表示完了をスクリーンリーダーへ伝える部品に渡す値。 */
type EditorReadyAnnouncementProps = {
  /** フォームを表示できたか。 */
  ready: boolean;
  /** 表示できたときに読み上げる文言。 */
  message: string;
};

/** 読み込み中からフォーム表示への切り替わりを polite な live region で伝える。 */
export const EditorReadyAnnouncement = ({
  ready,
  message,
}: EditorReadyAnnouncementProps): ReactNode => (
  <span aria-live="polite" className="sr-only">
    {ready && message}
  </span>
);
