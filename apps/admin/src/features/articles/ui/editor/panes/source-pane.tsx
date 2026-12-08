import type { ReactNode, Ref } from "react";

import { Overlay } from "@analemma/ui/layout";
import { Separator } from "@analemma/ui/primitives/separator";

import { EditorSlot } from "./editor-slot";

/** ソースエディタの面に渡す値。 */
type Props = {
  /** 面の名前。 */
  label: string;
  /** ソースエディタを開いているか。 */
  isOpen: boolean;
  /** ソースエディタを付ける要素。 */
  editorRef: Ref<HTMLDivElement>;
  /** 本文の1行目の上に置く、折り返しの切り替え。 */
  wrapToggle: ReactNode;
};

/** ソースエディタを置く面。 */
export const SourcePane = ({
  label,
  isOpen,
  editorRef,
  wrapToggle,
}: Props): ReactNode => (
  <section
    aria-label={label}
    className="absolute inset-0 min-h-0 overflow-clip bg-surface-muted article-source-editor @sm:relative"
    hidden={!isOpen}
  >
    <EditorSlot ref={editorRef} />
    <div className="article-source-wrap-toggle">{wrapToggle}</div>
    <Overlay className="hidden @sm:block" placement="end">
      <Separator className="h-full" orientation="vertical" />
    </Overlay>
  </section>
);
