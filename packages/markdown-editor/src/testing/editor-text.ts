import { EditorView } from "@codemirror/view";

const viewOf = (field: HTMLElement): EditorView => {
  const view = EditorView.findFromDOM(field);

  if (view === null) throw new Error("本文のエディタの要素ではありません");

  return view;
};

/** 画面に置いたエディタの、本文を打つ要素から、今の本文を読む。 */
export const readEditorText = (field: HTMLElement): string =>
  viewOf(field).state.sliceDoc();

/** 画面に置いたエディタの、本文を打つ要素を渡し、本文の全体を1回の変更で書き換える。 */
export const writeEditorText = (field: HTMLElement, text: string): void => {
  const view = viewOf(field);

  view.dispatch({
    changes: { from: 0, to: view.state.doc.length, insert: text },
  });
};
