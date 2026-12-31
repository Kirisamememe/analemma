import type { ReactNode } from "react";

import { HStack, VStack } from "@analemma/ui/layout";
import { Separator } from "@analemma/ui/primitives/separator";

/** 編集画面のレイアウトに渡す値。 */
type Props = {
  /** 一覧へ戻るリンク。 */
  back: ReactNode;
  /** 記事の公開状態。 */
  status: ReactNode;
  /** 上段に置く、ソースエディタと記事情報の欄を出し入れする操作。 */
  views?: ReactNode;
  /** 上段の右端に並べる、プレビューと、記事を server に書く操作。 */
  actions?: ReactNode;
  /** 本文の書式のツールバー。 */
  toolbar?: ReactNode;
  /** 記事情報の欄(広い幅では本文の右に並べる)。 */
  info?: ReactNode;
  /** 本文のエディタか、読み込み中・読み込めなかった欄。 */
  children: ReactNode;
};

/** 上段・書式のツールバー・本文・記事情報の欄を、画面の高さに収めて並べる。 */
export const ArticleEditorLayout = ({
  back,
  status,
  views,
  actions,
  toolbar,
  info,
  children,
}: Props): ReactNode => (
  <VStack className="h-full" gap={0}>
    <HStack
      align="center"
      as="header"
      className="relative z-sticky min-h-12 shrink-0 edge-b px-4 py-2 whitespace-nowrap"
      gap={2}
      wrap={false}
    >
      {back}
      <Separator className="mx-2 hidden h-4 @sm:block" orientation="vertical" />
      {status}
      <HStack className="ms-auto" gap={2} wrap={false}>
        {views !== undefined && (
          <>
            <HStack gap={1} wrap={false}>
              {views}
            </HStack>
            <Separator
              className="mx-1 hidden h-4 @sm:block"
              orientation="vertical"
            />
          </>
        )}
        {actions}
      </HStack>
    </HStack>
    <HStack align="stretch" className="min-h-0 grow" gap={0} wrap={false}>
      <VStack className="grow" gap={0}>
        {toolbar !== undefined && (
          <HStack
            className="relative z-sticky order-last shrink-0 edge-t @sm:order-0 @sm:edge-b"
            gap={0}
            wrap={false}
          >
            {toolbar}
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
