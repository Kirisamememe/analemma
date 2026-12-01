import { syntaxTree } from "@codemirror/language";
import type { EditorState } from "@codemirror/state";

import { blankLooks } from "./blank-looks";
import { blockLooks } from "./block-looks";
import type { Definitions } from "./definitions";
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
  /** 本文に書いてある、定義の名前。 */
  readonly definitions: Definitions;
};

const linePieces = (look: Look, state: EditorState): Look[] => {
  if (look.kind !== "hide") {
    return [look];
  }

  const first = state.doc.lineAt(look.from).number;
  const last = state.doc.lineAt(look.to).number;

  return Array.from({ length: last - first + 1 }, (_, index): Look => {
    const line = state.doc.line(first + index);

    return {
      kind: "hide",
      from: Math.max(line.from, look.from),
      to: Math.min(line.to, look.to),
    };
  });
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
    },
  });

  return [...looks, ...blankLooks(planning)]
    .flatMap((look) => linePieces(look, planning.state))
    .filter((look) => look.kind === "line" || look.to > look.from);
};

/** エディタの状態から、WYSIWYG エディタが本文に重ねる見た目を作る。 */
export const planLooks = ({
  definitions,
  focused,
  ranges,
  state,
}: LookRequest): Look[] =>
  ranges.flatMap((range) =>
    looksIn({
      state,
      range,
      definitions,
      touches: ({ from, to }) =>
        focused &&
        state.selection.ranges.some(
          (selected) => selected.from <= to && selected.to >= from,
        ),
    }),
  );
