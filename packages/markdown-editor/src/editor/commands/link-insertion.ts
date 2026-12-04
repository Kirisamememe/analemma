import { isolateHistory } from "@codemirror/commands";
import type { EditorState, TransactionSpec } from "@codemirror/state";

/** 挿入するリンク。 */
export type LinkInput = {
  /** リンクの文字。 */
  readonly text: string;
  /** リンク先の URL。 */
  readonly url: string;
};

const escapedLabel = (label: string): string =>
  label.replaceAll(/[\\\[\]]/gv, String.raw`\$&`);

const destination = (url: string): string =>
  /[\s\(\)<>]/v.test(url)
    ? `<${url.replaceAll("<", "%3C").replaceAll(">", "%3E")}>`
    : url;

/** 選んだ範囲を、リンクに置き換える変更を作る。 */
export const linkInsertion = (
  state: EditorState,
  { text, url }: LinkInput,
): TransactionSpec => {
  const { from, to } = state.selection.main;
  const target = url.trim();
  const label = text.trim() === "" ? target : text.trim();
  const insert = `[${escapedLabel(label)}](${destination(target)})`;

  return {
    changes: { from, to, insert },
    selection: { anchor: from + insert.length },
    annotations: isolateHistory.of("full"),
    scrollIntoView: true,
    userEvent: "input",
  };
};
