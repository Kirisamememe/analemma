import type { SyntaxNode } from "@lezer/common";

import type { Look } from "./look";
import { hidden, lineStarts, type Planning } from "./planning";

/** 番号つきの箇条書きの、各項目の表示番号。 */
type Numbering = {
  /** 項目の開始位置から引く番号。 */
  readonly numbers: ReadonlyMap<number, number>;
  /** 記号に使う幅(ch)。 */
  readonly width: number;
};

const MIN_WIDTH = 4;
const BLANKS = /[\t ]+/gv;
const PREFIX = /^[\t >\uFEFF]*/v;
const INITIAL = /^[\t ]*/v;

const enclosingItem = (node: SyntaxNode | null): SyntaxNode | null => {
  for (let next = node; next !== null; next = next.parent) {
    if (next.name === "ListItem") {
      return next;
    }
  }

  return null;
};

const numbersOf = (list: SyntaxNode, { state }: Planning): Numbering => {
  const items = list.getChildren("ListItem");
  const first = items[0]?.getChild("ListMark");
  const start = first ? Number(state.sliceDoc(first.from, first.to - 1)) : 1;

  return {
    numbers: new Map(items.map((item, index) => [item.from, start + index])),
    width: Math.max(MIN_WIDTH, String(start + items.length - 1).length + 2),
  };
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
  const lists = new Map<number, Numbering>();

  const numbers = (list: SyntaxNode): Numbering | undefined => {
    if (list.name !== "OrderedList") {
      return undefined;
    }

    const previous = lists.get(list.from);

    if (previous !== undefined) {
      return previous;
    }

    const numbering = numbersOf(list, planning);
    lists.set(list.from, numbering);

    return numbering;
  };

  return (node: SyntaxNode): Look[] => {
    if (
      node.name !== "ListMark" &&
      node.name !== "Paragraph" &&
      node.name !== "Task"
    ) {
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

    const style = `--mde-list-indent: ${String(indent)}ch; --mde-list-width: ${String(width)}ch`;
    const looks: Look[] = [];

    if (node.name !== "ListMark") {
      for (const from of lineStarts(planning, node)) {
        const line = state.doc.lineAt(from);

        if (from !== opening.from && !planning.touches(line)) {
          looks.push(
            {
              kind: "line",
              name: "mde-list mde-list-continuation",
              from,
              style,
            },
            ...hiddenIndent(PREFIX.exec(line.text)?.[0] ?? "", from),
          );
        }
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
    const number = numbering?.numbers.get(item.from);
    const task = number === undefined && mark.nextSibling?.name === "Task";

    if (firstOnLine) {
      looks.push(
        {
          kind: "line",
          from: opening.from,
          name: task ? "mde-list mde-list-task" : "mde-list",
          style,
        },
        ...hiddenIndent(prefix, opening.from),
      );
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
                : { type: "number", number },
          },
    );

    return looks;
  };
};
