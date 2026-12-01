import { syntaxTree } from "@codemirror/language";
import type { EditorState } from "@codemirror/state";

import { blockLooks } from "./block-looks";
import { inlineLooks } from "./inline-looks";
import type { Look } from "./look";
import type { Planning, Span } from "./planning";

/** `planLooks` に渡すもの。 */
export type LookRequest = {
  /** エディタの状態。 */
  readonly state: EditorState;
  /** 見た目を作る範囲。 */
  readonly ranges: readonly Span[];
  /** エディタにフォーカスがあるか。 */
  readonly focused: boolean;
};

const looksIn = (planning: Planning): Look[] => {
  const looks: Look[] = [];

  syntaxTree(planning.state).iterate({
    from: planning.range.from,
    to: planning.range.to,
    enter: ({ node }) => {
      looks.push(
        ...(inlineLooks(node, planning) ?? blockLooks(node, planning)),
      );

      return node.name !== "InlineCode";
    },
  });

  return looks;
};

/** エディタの状態から、WYSIWYG エディタが本文に重ねる見た目を作る。 */
export const planLooks = ({ focused, ranges, state }: LookRequest): Look[] =>
  ranges.flatMap((range) =>
    looksIn({
      state,
      range,
      touches: ({ from, to }) =>
        focused &&
        state.selection.ranges.some(
          (selected) => selected.from <= to && selected.to >= from,
        ),
    }),
  );
