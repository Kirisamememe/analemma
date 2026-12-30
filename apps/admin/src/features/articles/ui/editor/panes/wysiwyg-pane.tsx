import type { ReactNode, Ref } from "react";

import { merge } from "@analemma/ui/merge";

import { EditorSlot } from "./editor-slot";

/** WYSIWYG エディタの面に渡す値。 */
type Props = {
  /** 面の名前。 */
  label: string;
  /** ソースエディタを開いているか(並べられない幅では、上に被さる)。 */
  isSourceOpen: boolean;
  /** WYSIWYG エディタを付ける要素。 */
  editorRef: Ref<HTMLDivElement>;
};

/** WYSIWYG エディタを置く面。 */
export const WysiwygPane = ({
  label,
  isSourceOpen,
  editorRef,
}: Props): ReactNode => (
  <section
    aria-label={label}
    className={merge(
      "relative min-h-0 overflow-clip article-wysiwyg-editor",
      isSourceOpen && "invisible @sm:visible @sm:edge-l",
    )}
  >
    <EditorSlot ref={editorRef} />
  </section>
);
