import type { ReactNode, Ref } from "react";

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
    className={
      isSourceOpen
        ? "invisible relative min-h-0 overflow-clip @sm:visible @sm:edge-l @sm:article-wysiwyg-beside-source"
        : "relative min-h-0 overflow-clip"
    }
  >
    <EditorSlot ref={editorRef} />
  </section>
);
