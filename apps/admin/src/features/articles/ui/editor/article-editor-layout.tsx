import type { ReactNode } from "react";

import { HStack, Overlay, VStack } from "@analemma/ui/layout";
import { Separator } from "@analemma/ui/primitives/separator";

/** 編集の画面の骨組みに渡す値。 */
type Props = {
  /** 一覧へ戻るリンク。 */
  back: ReactNode;
  /** 記事の公開状態。 */
  status: ReactNode;
  /** 本文の表示を切り替える操作。 */
  toolbar?: ReactNode;
  /** 本文のエディタか、読み込み中・読み込めなかった欄。 */
  children: ReactNode;
};

/** 上段に戻るリンクと公開状態、操作の段と本文を、画面の高さに収めて並べる。 */
export const ArticleEditorLayout = ({
  back,
  status,
  toolbar,
  children,
}: Props): ReactNode => (
  <VStack className="h-full" gap={0}>
    <HStack
      align="center"
      as="header"
      className="relative min-h-12 shrink-0 px-4 py-2 whitespace-nowrap"
      gap={2}
      wrap={false}
    >
      {back}
      <Separator className="mx-2 h-4" orientation="vertical" />
      {status}
      <Overlay placement="bottom">
        <Separator />
      </Overlay>
    </HStack>
    {toolbar !== undefined && (
      <HStack
        align="center"
        className={[
          "relative order-last shrink-0 justify-end px-4 py-1",
          "@sm:order-0 @sm:justify-start",
        ]}
        gap={1}
        wrap={false}
      >
        {toolbar}
        <Overlay className="@sm:hidden" placement="top">
          <Separator />
        </Overlay>
        <Overlay className="hidden @sm:block" placement="bottom">
          <Separator />
        </Overlay>
      </HStack>
    )}
    <HStack
      align="stretch"
      className="relative isolate min-h-0 grow"
      gap={0}
      wrap={false}
    >
      {children}
    </HStack>
  </VStack>
);
