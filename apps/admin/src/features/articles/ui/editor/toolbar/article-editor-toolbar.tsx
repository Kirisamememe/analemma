import type { ReactNode } from "react";

import { HStack, Overlay } from "@analemma/ui/layout";
import { Separator } from "@analemma/ui/primitives/separator";

/** 操作の段に渡す値。 */
type Props = {
  /** 段の名前。 */
  label: string;
  /** ソースエディタを出す操作。 */
  sourceToggle: ReactNode;
  /** 本文の書式の操作。 */
  tools: ReactNode;
  /** 記事情報の欄を開く操作。 */
  info?: ReactNode;
};

/** 書式の操作を、ソースと記事情報を出す操作の間に置き、狭い幅では書式の操作を先に並べる。 */
export const ArticleEditorToolbar = ({
  label,
  sourceToggle,
  tools,
  info,
}: Props): ReactNode => (
  <HStack
    aria-label={label}
    as="fieldset"
    className="grow whitespace-nowrap @sm:px-4"
    gap={0}
    wrap={false}
  >
    <HStack
      className={[
        "relative ms-auto min-w-fit shrink-0 self-stretch ps-2",
        "@sm:flex-1 @sm:ps-0",
      ]}
      gap={1}
      wrap={false}
    >
      {sourceToggle}
      <Overlay className="@sm:hidden" placement="start">
        <Separator className="h-full" orientation="vertical" />
      </Overlay>
    </HStack>
    <div className="order-first scrollbar-none overflow-x-auto overscroll-x-contain px-2 py-1 @sm:order-0">
      {tools}
    </div>
    <HStack
      className="min-w-fit shrink-0 self-stretch ps-1 pe-4 @sm:flex-1 @sm:px-0"
      gap={1}
      justify="end"
      wrap={false}
    >
      {info}
    </HStack>
  </HStack>
);
