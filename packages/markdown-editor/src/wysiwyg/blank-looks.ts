import { syntaxTree } from "@codemirror/language";
import type { SyntaxNode } from "@lezer/common";

import type { Look } from "./look";
import { lineStarts, type Planning } from "./planning";

const CODE = /^(?:FencedCode|CodeBlock)$/v;
const HEADING = /^(?:ATX|Setext)Heading[1-6]$/v;
const BLANK = /^\s*$/v;

const isInside = (node: SyntaxNode | null, names: RegExp): boolean =>
  node !== null && (names.test(node.name) || isInside(node.parent, names));

const isAfterHeading = ({ state }: Planning, from: number): boolean =>
  from > 0 &&
  isInside(
    syntaxTree(state).resolve(state.doc.lineAt(from - 1).from, 1),
    HEADING,
  );

/** 空行に付ける見た目を作る。 */
export const blankLooks = (planning: Planning): Look[] => {
  const { state } = planning;

  return lineStarts(planning, planning.range)
    .filter(
      (from) =>
        BLANK.test(state.doc.lineAt(from).text) &&
        !isInside(syntaxTree(state).resolve(from, 1), CODE),
    )
    .map((from) => ({
      kind: "line",
      from,
      name: isAfterHeading(planning, from)
        ? "mde-blank mde-blank-tight"
        : "mde-blank",
    }));
};
