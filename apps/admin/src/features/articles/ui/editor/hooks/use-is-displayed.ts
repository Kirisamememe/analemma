import { useState } from "react";

/** 付けた要素が描かれているか(大きさを持つか)を読む。 */
export const useIsDisplayed = () => {
  const [isDisplayed, setIsDisplayed] = useState(false);

  const attach = (element: HTMLElement | null) => {
    if (!element) return;

    const observer = new ResizeObserver(([entry]) => {
      setIsDisplayed((entry?.contentRect.width ?? 0) > 0);
    });

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  };

  return { attach, isDisplayed };
};
