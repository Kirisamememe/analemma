import { use, useEffect, useRef } from "react";

import { PageBarContext } from "../page-bar-context";

/** 付けた見出しがスクロールで上部のバーの下に隠れたかを、バーに知らせる ref を返す。 */
export const useBarPassing = () => {
  const { bar, setIsHeadingPast } = use(PageBarContext);
  const heading = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const listening = new AbortController();
    const options = { passive: true, signal: listening.signal };

    const update = (): void => {
      if (heading.current === null || bar.current === null) return;

      setIsHeadingPast(
        heading.current.getBoundingClientRect().bottom <
          bar.current.getBoundingClientRect().bottom,
      );
    };

    update();
    window.addEventListener("scroll", update, options);
    window.addEventListener("resize", update, options);

    return () => {
      listening.abort();
      setIsHeadingPast(false); // 見出しの無い読み込み中の欄に替わっても、行き先の文言を出す
    };
  }, [bar, setIsHeadingPast]);

  return heading;
};
