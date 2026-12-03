import type { SyntaxNode } from "@lezer/common";

import {
  containerIndent,
  fenceIndent,
  verbatimStart,
} from "@analemma/markdown-parser/syntax";

import { blockContext } from "../blocks/block-context";
import { blockLayout, offsetCss } from "../blocks/block-layout";
import type { Look } from "./look";
import { hidden, lineStarts, type Planning } from "./planning";

const BLANKS = /[\t ]+/gv;
const PREFIX = /^[\t >\uFEFF]*/v;
const INITIAL = /^[\t ]*/v;

const VERBATIM = new Set([
  "FencedCode",
  "HTMLBlock",
  "CommentBlock",
  "ProcessingInstructionBlock",
]);

const enclosingItem = (node: SyntaxNode | null): SyntaxNode | null => {
  for (let next = node; next !== null; next = next.parent) {
    if (next.name === "ListItem") {
      return next;
    }
  }

  return null;
};

const hiddenIndent = (prefix: string, start: number): Look[] =>
  hidden(
    [...prefix.matchAll(BLANKS)].map(({ index, 0: text }) => ({
      from:
        start +
        index +
        Number(prefix[index - 1] === ">" && text.startsWith(" ")),
      to: start + index + text.length,
    })),
  );

/** 見えている範囲の箇条書きに、構文木の階層と番号を使った見た目を付ける。 */
export const listLooksFor = (planning: Planning) => {
  const { state } = planning;

  const source = {
    text: (from: number, to: number) => state.sliceDoc(from, to),
    lineStart: (pos: number) => state.doc.lineAt(pos).from,
  };

  return (node: SyntaxNode): Look[] => {
    if (node.name !== "ListMark" && !node.type.is("LeafBlock")) {
      return [];
    }

    const item = enclosingItem(node.parent);
    const mark = item?.getChild("ListMark");

    if (!mark) {
      return [];
    }

    const opening = state.doc.lineAt(mark.from);
    const looks: Look[] = [];

    if (node.name !== "ListMark") {
      const literal = VERBATIM.has(node.name);
      const base = literal ? containerIndent(node, source) : undefined;
      const extra = literal ? fenceIndent(node, source) : 0;

      for (const from of lineStarts(planning, node)) {
        const line = state.doc.lineAt(from);

        if (from === opening.from || planning.touches(line)) {
          continue;
        }

        const prefix = base
          ? verbatimStart(line.text, [base(line), extra])
          : undefined;

        const raw = prefix
          ? line.text.slice(0, prefix.index)
          : (PREFIX.exec(line.text)?.[0] ?? "");

        if (prefix && prefix.spaces > 0) {
          looks.push({
            kind: "line",
            name: "mde-list-continuation",
            from,
            style: `--mde-list-code-spaces: ${String(prefix.spaces)}ch`,
          });
        }

        looks.push(...hiddenIndent(raw, from));
      }

      return looks;
    }

    if (planning.touches(opening)) {
      return [];
    }

    const prefix = opening.text.slice(0, mark.from - opening.from);
    const firstOnLine = PREFIX.exec(prefix)?.[0] === prefix;
    const after = opening.text.slice(mark.to - opening.from);
    const to = mark.to + (INITIAL.exec(after)?.[0].length ?? 0);
    const marker = blockLayout(blockContext(node, state) ?? []).markers.at(-1);

    if (!marker) {
      return [];
    }

    if (firstOnLine) {
      looks.push(...hiddenIndent(prefix, opening.from));
    }

    const task =
      marker.value === "bullet"
        ? mark.nextSibling?.getChild("TaskMarker")
        : null;

    if (task) {
      looks.push(
        { kind: "line", name: "mde-list-task", from: opening.from },
        { kind: "hide", from: task.to, to: task.to + 1 },
        { kind: "hide", from: mark.from, to },
      );
    } else {
      const left = offsetCss(marker.offset);

      looks.push({
        kind: "widget",
        from: mark.from,
        to,
        widget:
          marker.value === "bullet"
            ? { type: "bullet", left }
            : { type: "number", number: marker.value, left },
      });
    }

    return looks;
  };
};
