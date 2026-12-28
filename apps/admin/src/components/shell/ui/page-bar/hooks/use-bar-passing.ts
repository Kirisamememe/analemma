import { use } from "react";

import { PageBarContext } from "../page-bar-context";

/** 付けた見出しがスクロールで帯の下に隠れたかを、帯に知らせる ref callback を返す。 */
export const useBarPassing = () => {
  const { bar, setIsHeadingPast } = use(PageBarContext);

  return (heading: HTMLElement | null) => {
    if (heading === null || bar === null) return;

    const listening = new AbortController();
    const options = { passive: true, signal: listening.signal };

    const update = (): void => {
      setIsHeadingPast(
        heading.getBoundingClientRect().bottom <
          bar.getBoundingClientRect().bottom,
      );
    };

    update();
    window.addEventListener("scroll", update, options);
    window.addEventListener("resize", update, options);

    return () => {
      listening.abort();
      setIsHeadingPast(false); // 見出しの無い読み込み中の欄に替わっても、行き先の文言を出す
    };
  };
};
