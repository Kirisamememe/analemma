import { syntaxTree } from "@codemirror/language";
import type { EditorState } from "@codemirror/state";

import { type Definitions, linkTarget } from "@analemma/markdown-parser/syntax";

import type { Span } from "../../span";
import { blockLinesFor } from "../blocks/block-lines";
import type { DirectiveDrawing } from "../figures/directive-drawings";
import { blankLooks } from "./blank-looks";
import { blockLooks } from "./block-looks";
import { inlineLooks } from "./inline-looks";
import { listLooksFor } from "./list-looks";
import type { Look } from "./look";
import { type Planning, selectionTouches } from "./planning";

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
  const blocks = blockLinesFor(planning);
  const listLooks = listLooksFor(planning);
  let literalUntil = -1;

  const context = {
    definitions: planning.definitions,
    text: (from: number, to: number) => planning.state.sliceDoc(from, to),
    lineStart: (pos: number) => planning.state.doc.lineAt(pos).from,
  };

  syntaxTree(planning.state).iterate({
    from: planning.range.from,
    to: planning.range.to,
    enter: ({ node }) => {
      if (node.from < literalUntil) {
        if (node.name === "QuoteMark") {
          looks.push(...blockLooks(node, planning));
        }

        return true;
      }

      blocks.enter(node);
      const applied = inlineLooks(node, planning) ?? blockLooks(node, planning);
      looks.push(...listLooks(node), ...applied);

      if (
        node.name === "Table" ||
        (node.name === "Image" && linkTarget(node, context) !== undefined) ||
        node.name === "DirectiveFence" ||
        (node.name === "LeafDirective" && applied.length === 0)
      ) {
        literalUntil = node.to;
        return node.parent?.name !== "Document";
      }

      return true;
    },
  });

  return shaped(
    [...blocks.lines.values(), ...looks, ...blankLooks(planning)],
    planning.state,
  );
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
