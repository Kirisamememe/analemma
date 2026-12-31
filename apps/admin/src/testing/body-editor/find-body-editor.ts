import { act, screen, within } from "@testing-library/react";

import {
  readEditorText,
  writeEditorText,
} from "@analemma/markdown-editor/testing";

/** 編集の画面で開いている、本文のエディタ。 */
export type OpenedBodyEditor = {
  /** ソースエディタの、本文を入力する要素。 */
  readonly field: HTMLElement;
  /** 今の本文を返す。 */
  readonly value: () => string;
  /** 本文の全体を書き換える。 */
  readonly write: (body: string) => void;
};

/** 編集の画面が本文のエディタを開くのを待ち、読み書きする操作を返す。 */
export const findBodyEditor = async (): Promise<OpenedBodyEditor> => {
  const pane = await screen.findByLabelText("ソースエディタ"); // 閉じていても見つかるように、role では探さない
  const field = await within(pane).findByRole("textbox", { hidden: true });

  return {
    field,
    value: () => readEditorText(field),
    write: (body) => {
      act(() => {
        writeEditorText(field, body);
      });
    },
  };
};
