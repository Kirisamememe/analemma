import type { ReactNode, Ref } from "react";

import { EditorSlot } from "./editor-slot";

/** ソースエディタの面に渡す値。 */
type Props = {
  /** 面の名前。 */
  label: string;
  /** ソースエディタを開いているか。 */
  isOpen: boolean;
  /** ソースエディタを付ける要素。 */
  editorRef: Ref<HTMLDivElement>;
};

/** ソースエディタを置く面。 */
export const SourcePane = ({ label, isOpen, editorRef }: Props): ReactNode => (
  <section
    aria-label={label}
    className="absolute inset-0 min-h-0 overflow-clip bg-surface-inset article-source-editor @sm:relative"
    hidden={!isOpen}
  >
    <EditorSlot ref={editorRef} />
  </section>
);
