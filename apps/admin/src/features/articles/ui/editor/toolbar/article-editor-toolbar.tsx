import type { ReactNode } from "react";

import { merge } from "@analemma/ui/merge";

/** 書式のツールバーに渡す値。 */
type Props = {
  /** ツールバーの名前。 */
  label: string;
  /** 本文の書式の操作。 */
  children: ReactNode;
};

/** 書式の操作を、本文と同じ幅で本文の中央にそろえて置くツールバー。 */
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
