import { useNavigate, useRouter, useSearch } from "@tanstack/react-router";
import { useRef } from "react";

import type { EditArticleSearch } from "../logic/edit-article-search";

const FROM = "/signed-in/articles/$id";

/** プレビューを出しているかを URL に持ち、ブラウザの戻る操作でも閉じられるようにする。 */
export const useArticlePreview = (id: string) => {
  const { preview = false } = useSearch({ from: FROM });
  const navigate = useNavigate();
  const router = useRouter();
  const isOpenedHere = useRef(false);

  const move = (search: EditArticleSearch, replace: boolean): void => {
    void navigate({
      to: "/articles/$id",
      params: { id },
      search,
      replace,
      resetScroll: false,
    });
  };

  return {
    isOpen: preview,
    href: router.buildLocation({ to: "/articles/$id", params: { id } }).href,
    open: () => {
      isOpenedHere.current = true;
      move({ preview: true }, false);
    },
    close: () => {
      const isWithinBody = router.history.location.hash !== ""; // 本文の脚注へ移った後は、1つ前もプレビュー

      if (isOpenedHere.current && !isWithinBody) {
        router.history.back(); // 編集の画面を履歴に重ねない
      } else {
        move({}, true);
      }
    },
  };
};
