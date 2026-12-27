import type { PreviewAccess } from "@/features/articles/preview/logic/preview-access";

/** プレビューの操作を受けても、何もしない。 */
const ignore = (): void => undefined;

/** プレビューを使わないテストで、編集の画面に渡す閉じたプレビュー。 */
export const CLOSED_PREVIEW: PreviewAccess = {
  isOpen: false,
  open: ignore,
  close: ignore,
  onPublished: ignore,
  back: null,
};
