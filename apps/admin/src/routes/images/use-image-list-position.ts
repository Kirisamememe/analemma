import { useRouteContext, useSearch } from "@tanstack/react-router";
import { useCallback } from "react";

import { findImageReturnLink } from "./logic/find-image-return-link";

import { imagesListKey } from "@/queries/images-query";

/** 画像から一覧へ戻ったときの focus と表示位置を復元する。 */
export const useImageListPosition = () => {
  const { imageListPosition: position, queryClient } = useRouteContext({
    from: "/signed-in/images",
  });

  const filter = useSearch({ from: "/signed-in/images" });

  return useCallback(
    (root: HTMLDivElement | null) => {
      if (root === null || position.current === undefined) return;

      const saved = position.current;
      const key = imagesListKey(filter);
      let unsubscribe: (() => void) | undefined;

      const restore = () => {
        const state = queryClient.getQueryState(key);

        if (
          state?.fetchStatus === "fetching" &&
          (state.isInvalidated || state.data === undefined)
        ) {
          if (unsubscribe !== undefined) return;

          unsubscribe = queryClient.getQueryCache().subscribe(() => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(restore);
          });

          return;
        }

        unsubscribe?.();

        if (document.activeElement !== document.body) return;

        const links = Array.from(
          root.querySelectorAll<HTMLAnchorElement>('a[href^="/images/"]'),
        );

        const target =
          findImageReturnLink(links, saved) ??
          root.querySelector<HTMLButtonElement>("button");

        if (target === null) return;

        delete position.current;
        target.focus({ preventScroll: true });
        window.scrollTo({ top: saved.top, behavior: "instant" });
        target.scrollIntoView({ block: "nearest", behavior: "instant" });
      };

      let frame = requestAnimationFrame(restore);

      return () => {
        unsubscribe?.();
        cancelAnimationFrame(frame);
      };
    },
    [position, queryClient, filter],
  );
};
