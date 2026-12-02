import { syntaxTree } from "@codemirror/language";
import type { EditorState } from "@codemirror/state";

import type { Definitions } from "@analemma/markdown-parser/syntax";

import { wholeSyntaxTree } from "../../editor/markdown-language";
import type { DirectiveDrawing } from "../figures/directive-drawings";
import { isDrawnTable } from "../tables/table-looks";
import { blankLooks } from "./blank-looks";
import { blockLooks } from "./block-looks";
import { inlineLooks } from "./inline-looks";
import type { Look } from "./look";
import { type Planning, selectionTouches, type Span } from "./planning";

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
  /** directive の描き方の一覧。 */
  readonly drawings: readonly DirectiveDrawing[];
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

const shaped = (looks: readonly Look[], state: EditorState): Look[] =>
  looks
    .flatMap((look) => linePieces(look, state))
    .filter((look) => look.kind === "line" || look.to > look.from);

const looksIn = (planning: Planning): Look[] => {
  const looks: Look[] = [];

  syntaxTree(planning.state).iterate({
    from: planning.range.from,
    to: planning.range.to,
    enter: ({ node }) => {
      looks.push(
        ...(inlineLooks(node, planning) ?? blockLooks(node, planning)),
      );

      return !isDrawnTable(node);
    },
  });

  return shaped([...looks, ...blankLooks(planning)], planning.state);
};

/** 本文の全体から、行の中の記法に重ねる見た目だけを作る。 */
export const planInlineLooks = (
  state: EditorState,
  definitions: Definitions,
): Look[] => {
  const looks: Look[] = [];

  const planning: Planning = {
    state,
    range: { from: 0, to: state.doc.length },
    definitions,
    drawings: [],
    touches: () => false,
  };

  wholeSyntaxTree(state).iterate({
    enter: ({ node }) => {
      looks.push(...(inlineLooks(node, planning) ?? []));
    },
  });

  return shaped(looks, state);
};

/** エディタの状態から、WYSIWYG エディタが本文に重ねる見た目を作る。 */
export const planLooks = ({
  definitions,
  drawings,
  focused,
  ranges,
  state,
}: LookRequest): Look[] =>
  ranges.flatMap((range) =>
    looksIn({
      state,
      range,
      definitions,
      drawings,
      touches: selectionTouches(state, focused),
    }),
  );
