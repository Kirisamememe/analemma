import { useState } from "react";

/** ref を付けた要素が表示されているか(大きさがあるか)を判定する。 */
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
