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
      if (isOpenedHere.current) {
        router.history.back(); // 編集の画面を履歴に重ねない
      } else {
        move({}, true); // プレビューの URL を直に開いたときは、戻る先が無い
      }
    },
  };
};
