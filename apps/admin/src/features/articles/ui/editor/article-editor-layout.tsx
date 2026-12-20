import type { ReactNode } from "react";

import { HStack, Overlay, VStack } from "@analemma/ui/layout";
import { Separator } from "@analemma/ui/primitives/separator";

/** 編集の画面の骨組みに渡す値。 */
type Props = {
  /** 一覧へ戻るリンク。 */
  back: ReactNode;
  /** 記事の公開状態。 */
  status: ReactNode;
  /** 上段の終わりの端に並べる、記事を server に書く操作。 */
  actions?: ReactNode;
  /** 本文の表示を切り替える操作。 */
  toolbar?: ReactNode;
  /** 記事情報の欄(広い幅では本文の右に並べる)。 */
  info?: ReactNode;
  /** 本文のエディタか、読み込み中・読み込めなかった欄。 */
  children: ReactNode;
};

/** 上段に戻るリンクと公開状態と記事を書く操作、その下に操作の段・本文・記事情報の欄を、画面の高さに収めて並べる。 */
export const ArticleEditorLayout = ({
  back,
  status,
  actions,
  toolbar,
  info,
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
      <HStack className="ms-auto" gap={2} wrap={false}>
        {actions}
      </HStack>
      <Overlay placement="bottom">
        <Separator />
      </Overlay>
    </HStack>
    <HStack align="stretch" className="min-h-0 grow" gap={0} wrap={false}>
      <VStack className="grow" gap={0}>
        {toolbar !== undefined && (
          <HStack
            className="relative order-last shrink-0 @sm:order-0"
            gap={0}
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
      {info}
    </HStack>
  </VStack>
);
