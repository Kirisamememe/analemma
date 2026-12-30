import { useState } from "react";

/** 付けた要素が描かれているか(大きさを持つか)を読む。 */
export const useIsDisplayed = () => {
  const [isDisplayed, setIsDisplayed] = useState(false);

  const attach = (element: HTMLElement | null) => {
    if (!element) return;

    setIsDisplayed(element.getBoundingClientRect().width > 0); // 最初に描く前に読み、描いた後で並びを動かさない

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
