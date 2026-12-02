import type { EditorState } from "@codemirror/state";
import { NodeWeakMap, type SyntaxNode } from "@lezer/common";

/** 最後に番号を付けた項目。 */
type LastItem = {
  /** リストの開始位置からの文字数。 */
  readonly offset: number;
  /** 先頭の項目を0とした順番。 */
  readonly index: number;
};

const lastItems = new NodeWeakMap<LastItem>();

const indexOf = (list: SyntaxNode, item: SyntaxNode): number => {
  const offset = item.from - list.from;
  const last = lastItems.get(list);

  const nearest =
    last && Math.abs(last.offset - offset) < offset
      ? last
      : { offset: 0, index: 0 };

  const backwards = offset >= nearest.offset;
  const cursor = item.cursor();
  let index = nearest.index;

  while (cursor.from !== list.from + nearest.offset) {
    if (cursor.name === "ListItem") {
      index += backwards ? 1 : -1;
    }

    if (!(backwards ? cursor.prevSibling() : cursor.nextSibling())) {
      break;
    }
  }

  lastItems.set(list, { offset, index });

  return index;
};

/** 番号つきの箇条書きの開始番号と行数から、記号の幅と各項目の表示番号を求める。 */
export const listNumbering = (list: SyntaxNode, state: EditorState) => {
  const mark = list.firstChild?.firstChild;
  const start = mark ? Number(state.sliceDoc(mark.from, mark.to - 1)) : 1;
  const last = list.lastChild?.from ?? list.from;

  const linesAfterStart =
    state.doc.lineAt(last).number - state.doc.lineAt(list.from).number;

  return {
    width: Math.max(4, String(start + linesAfterStart).length + 2),
    numberAt: (item: SyntaxNode) => start + indexOf(list, item),
  };
};
