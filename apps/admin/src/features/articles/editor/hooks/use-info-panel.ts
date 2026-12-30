import { useState } from "react";

import { useIsDisplayed } from "@/components/shell/ui/hooks/use-is-displayed";

/** 記事情報の欄の開け閉めを、広い幅の欄と狭い幅のシートで別に持つ。 */
export const useInfoPanel = () => {
  const { attach, isDisplayed: isWide } = useIsDisplayed();
  const [isPanelOpen, setIsPanelOpen] = useState(true);
  const [isSheetOpen, setIsSheetOpen] = useState(false); // 本文を覆うので、押すまで出さない

  return {
    /** 広い幅でだけ描く要素に付ける ref。 */
    widthRef: attach,
    isWide,
    isOpen: isWide ? isPanelOpen : isSheetOpen,
    setIsOpen: isWide ? setIsPanelOpen : setIsSheetOpen,
  };
};
