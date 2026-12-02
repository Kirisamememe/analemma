import type { SyntaxNode } from "@lezer/common";

import {
  containerIndent,
  fenceIndent,
  verbatimStart,
} from "@analemma/markdown-parser/syntax";

import { listNumbering } from "./list-number";
import type { Look } from "./look";
import { hidden, lineStarts, type Planning } from "./planning";

const MIN_WIDTH = 4;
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

  const lists = new Map<number, ReturnType<typeof listNumbering>>();
  let markerLine = -1;
  let innerWidth = 0;

  const numbers = (list: SyntaxNode) => {
    if (list.name !== "OrderedList") {
      return undefined;
    }

    const previous = lists.get(list.from);

    if (previous !== undefined) {
      return previous;
    }

    const numbering = listNumbering(list, state);
    lists.set(list.from, numbering);

    return numbering;
  };

  return (node: SyntaxNode): Look[] => {
    if (node.name !== "ListMark" && !node.type.is("LeafBlock")) {
      return [];
    }

    const item = enclosingItem(node.parent);
    const list = item?.parent;
    const mark = item?.getChild("ListMark");

    if (!item || !list || !mark) {
      return [];
    }

    const opening = state.doc.lineAt(mark.from);
    const numbering = numbers(list);
    const width = numbering?.width ?? MIN_WIDTH;
    let indent = 0;

    for (let outer = list.parent; outer !== null; outer = outer.parent) {
      if (outer.name === "ListItem" && outer.parent !== null) {
        indent += numbers(outer.parent)?.width ?? MIN_WIDTH;
      }
    }

    const style = `--mde-list-indent: ${String(indent)}; --mde-list-width: ${String(width)}`;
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

        looks.push(
          {
            kind: "line",
            name: "mde-list mde-list-continuation",
            from,
            style:
              prefix && prefix.spaces > 0
                ? `${style}; --mde-list-code-spaces: ${String(prefix.spaces)}ch`
                : style,
          },
          ...hiddenIndent(raw, from),
        );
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
    const number = numbering?.numberAt(item);

    const task =
      number === undefined ? mark.nextSibling?.getChild("TaskMarker") : null;

    if (firstOnLine || markerLine === opening.from) {
      innerWidth = firstOnLine ? 0 : innerWidth + width;
      markerLine = opening.from;
      looks.push({
        kind: "line",
        from: opening.from,
        name: task ? "mde-list mde-list-task" : "mde-list",
        style: firstOnLine ? style : `--mde-list-inner: ${String(innerWidth)}`,
      });

      if (firstOnLine) {
        looks.push(...hiddenIndent(prefix, opening.from));
      }

      if (task) {
        looks.push({ kind: "hide", from: task.to, to: task.to + 1 });
      }
    }

    looks.push(
      task
        ? { kind: "hide", from: mark.from, to }
        : {
            kind: "widget",
            from: mark.from,
            to,
            widget:
              number === undefined
                ? { type: "bullet" }
                : { type: "number", number, width },
          },
    );

    return looks;
  };
};
