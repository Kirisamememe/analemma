import type { ReactNode } from "react";

import { merge } from "@analemma/ui/merge";

/** 操作の段に渡す値。 */
type Props = {
  /** 段の名前。 */
  label: string;
  /** 本文の書式の操作。 */
  children: ReactNode;
};

/** 書式の操作を、本文と同じ幅で本文の中央にそろえて置く段。 */
export const ArticleEditorToolbar = ({ label, children }: Props): ReactNode => (
  <fieldset
    aria-label={label}
    className={merge(
      "mx-auto w-full px-2 py-1 @sm:max-w-article-toolbar @sm:px-1",
      "scrollbar-none overflow-x-auto overscroll-x-contain whitespace-nowrap",
    )}
  >
    {children}
  </fieldset>
);
