import { syntaxTree } from "@codemirror/language";
import { type EditorState, StateField } from "@codemirror/state";
import { NodeWeakMap, type SyntaxNode, type Tree } from "@lezer/common";

/** 最後に番号を付けた項目。 */
type LastItem = {
  /** リストの開始位置からの文字数。 */
  readonly offset: number;
  /** 先頭の項目を0とした順番。 */
  readonly index: number;
};

const lastItems = new NodeWeakMap<LastItem>();

/** 編集より前の行を、直前の構文木と照合するための範囲。 */
type PreviousPrefix = {
  /** 編集する前の構文木。 */
  readonly tree: Tree;
  /** 最初に編集した行の開始位置。 */
  readonly until: number;
};

/** 箇条書きの番号を引き継げる、編集より前の行。 */
export const listPrefix = StateField.define<PreviousPrefix | null>({
  create: () => null,
  update: (previous, transaction) => {
    if (transaction.reconfigured) {
      return null;
    }

    if (!transaction.docChanged) {
      return previous;
    }

    const state = transaction.startState;
    let firstChange = state.doc.length;
    transaction.changes.iterChangedRanges((from) => {
      firstChange = Math.min(firstChange, from);
    });

    return {
      tree: syntaxTree(state),
      until: state.doc.lineAt(firstChange).from,
    };
  },
});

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

const reusePrefix = (anchor: SyntaxNode | null, tree: Tree): void => {
  const list = anchor?.parent;

  if (anchor?.name !== "ListItem" || !list) {
    return;
  }

  const old = tree.resolve(anchor.from, 1).parent;
  const parent = old?.parent;

  if (
    old?.name === "ListItem" &&
    old.from === anchor.from &&
    parent?.name === "OrderedList" &&
    parent.from === list.from &&
    lastItems.get(parent)
  ) {
    lastItems.set(list, {
      offset: anchor.from - list.from,
      index: indexOf(parent, old),
    });
  }
};

/** 番号つきの箇条書きの開始番号と行数から、記号の幅と各項目の表示番号を求める。 */
export const listNumbering = (list: SyntaxNode, state: EditorState) => {
  const mark = list.firstChild?.firstChild;
  const start = mark ? Number(state.sliceDoc(mark.from, mark.to - 1)) : 1;
  const last = list.lastChild?.from ?? list.from;

  const linesAfterStart =
    state.doc.lineAt(last).number - state.doc.lineAt(list.from).number;

  const prefix = state.field(listPrefix, false);

  return {
    width: Math.max(4, String(start + linesAfterStart).length + 2),
    numberAt: (item: SyntaxNode) => {
      if (prefix && !lastItems.get(list)) {
        const before = Math.min(item.from + 1, prefix.until);
        reusePrefix(list.childBefore(before), prefix.tree);
      }

      return start + indexOf(list, item);
    },
  };
};
