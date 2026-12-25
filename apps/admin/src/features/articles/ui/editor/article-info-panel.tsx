import type { ReactNode, Ref } from "react";

import { Overlay, VStack } from "@analemma/ui/layout";
import { ScrollView } from "@analemma/ui/primitives/navigation";
import { Sheet } from "@analemma/ui/primitives/overlays";
import { Separator } from "@analemma/ui/primitives/separator";

import { useIsDisplayed } from "./hooks/use-is-displayed";

/** 記事情報の欄に渡す値。 */
type Props = {
  /** 欄の名前。 */
  label: string;
  /** シートを閉じるボタンの名前。 */
  closeLabel: string;
  /** 欄を出しているか。 */
  isOpen: boolean;
  /** ほかの画面を重ねて、編集の画面を隠しているか。 */
  isCovered?: boolean;
  /** 欄の開け閉めを知らせる関数。 */
  onOpenChange: (isOpen: boolean) => void;
  /** 項目を並べる要素の ref。 */
  contentRef?: Ref<HTMLDivElement>;
  /** 記事情報の項目。 */
  children?: ReactNode;
};

/** 広い幅では本文の右に並べ、狭い幅では画面の終わりの端からシートで出す、記事情報の欄。 */
export const ArticleInfoPanel = ({
  label,
  closeLabel,
  isOpen,
  isCovered = false,
  onOpenChange,
  contentRef,
  children,
}: Props): ReactNode => {
  const { attach, isDisplayed: isWide } = useIsDisplayed();

  return (
    <>
      <span
        aria-hidden
        className="absolute hidden size-px @md:block"
        ref={attach}
      />
      {isWide ? (
        <aside
          aria-label={label}
          className="relative min-h-0 w-sheet flex-none"
          hidden={!isOpen}
        >
          <ScrollView label={label} orientation="vertical" scrollbar="overlay">
            <VStack className="px-4 py-6" gap={6} ref={contentRef}>
              {children}
            </VStack>
          </ScrollView>
          <Overlay placement="start">
            <Separator className="h-full" orientation="vertical" />
          </Overlay>
        </aside>
      ) : (
        <Sheet
          closeLabel={closeLabel}
          isOpen={isOpen && !isCovered} // シートは、重ねた画面の上に出る
          onOpenChange={onOpenChange}
          title={label}
        >
          <VStack gap={6} ref={contentRef}>
            {children}
          </VStack>
        </Sheet>
      )}
    </>
  );
};
