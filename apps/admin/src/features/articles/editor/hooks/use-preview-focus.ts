import { type RefCallback, useState } from "react";

/** プレビューの枠に付けた ref で、開いたら枠に、閉じたら編集の画面に focus を移す。 */
export const usePreviewFocus = (
  focusEditing: () => void,
): RefCallback<HTMLElement> => {
  const [attach] = useState(() => (preview: HTMLElement | null) => {
    if (preview === null) return;

    preview.focus({ preventScroll: true });

    return () => {
      queueMicrotask(focusEditing); // 編集の画面が、操作を受けるように戻ってから移す
    };
  });

  return attach;
};
