import { history } from "@codemirror/commands";
import { EditorState } from "@codemirror/state";

import { markdownLanguage } from "../editor/markdown-language";

const CURSOR = "‸";
const START = "«";
const END = "»";

/** `‸` でカーソルを、`«` と `»` で選択を書いた本文から、状態を作る。 */
export const sceneState = (scene: string): EditorState => {
  const start = scene.indexOf(START);
  const doc = scene.replace(CURSOR, "").replace(START, "").replace(END, "");
  const anchor = start === -1 ? scene.indexOf(CURSOR) : start;
  const head = start === -1 ? anchor : scene.indexOf(END) - START.length;

  return EditorState.create({
    doc,
    extensions: [markdownLanguage.extension, history()],
    selection: { anchor, head },
  });
};

/** 状態の本文と選択を、`sceneState` に渡せる書き方に戻す。 */
export const sceneOf = (state: EditorState): string => {
  const { from, to } = state.selection.main;

  if (from === to) {
    return `${state.sliceDoc(0, from)}${CURSOR}${state.sliceDoc(from)}`;
  }

  return `${state.sliceDoc(0, from)}${START}${state.sliceDoc(from, to)}${END}${state.sliceDoc(to)}`;
};
