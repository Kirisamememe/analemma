import { useState } from "react";

import { focusFirstInvalidField } from "@analemma/ui/primitives/form-fields";

const createPreviewFocus = (focusEditing: () => void) => {
  let info: HTMLElement | null = null;
  let isFixing = false;

  const focusProblem = (): void => {
    if (!isFixing || info === null) return;

    isFixing = false;
    focusFirstInvalidField(info.parentElement);
  };

  return {
    /** プレビューの枠に付ける。 */
    previewRef: (preview: HTMLElement | null) => {
      if (preview === null) return;

      preview.focus({ preventScroll: true });

      return () => {
        queueMicrotask(() => {
          if (isFixing) focusProblem();
          else focusEditing();
        }); // 編集の画面が、操作を受けるように戻ってから移す
      };
    },
    /** 記事情報の欄と並べた目印に付ける。 */
    infoRef: (anchor: HTMLElement | null) => {
      if (anchor === null) return;

      info = anchor;
      focusProblem(); // 狭い幅では、プレビューを閉じてから欄が付く

      return () => {
        info = null;
      };
    },
    /** プレビューを閉じた後の focus の行き先を、記事情報の誤りの欄にする。 */
    fixNext: () => {
      isFixing = true;
    },
  };
};

/** プレビューを開いたら枠に、閉じたら本文か直す欄に focus を移す ref と操作を作る。 */
export const usePreviewFocus = (focusEditing: () => void) => {
  const [focus] = useState(() => createPreviewFocus(focusEditing));

  return focus;
};
