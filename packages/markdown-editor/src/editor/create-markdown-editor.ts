import {
  defaultKeymap,
  history,
  historyKeymap,
  redo,
  undo,
} from "@codemirror/commands";
import {
  EditorState,
  type Extension,
  type StateCommand,
  type Transaction,
} from "@codemirror/state";
import { EditorView, type KeyBinding, keymap } from "@codemirror/view";

import { markdownLanguage } from "./markdown-language";
import { lastChangedEnd, relayOf } from "./text-relay";

/** `createMarkdownEditor` に渡すもの。 */
export type MarkdownEditorOptions = {
  /** 最初の本文。 */
  readonly doc: string;
  /** 本文が変わるたびに呼ぶ関数。 */
  readonly onChange?: () => void;
};

/** 本文のエディタ。 */
export type MarkdownEditor = {
  /** ソースエディタの要素。 */
  readonly source: HTMLElement;
  /** WYSIWYG エディタの要素。 */
  readonly wysiwyg: HTMLElement;
  /** 今の本文を返す。 */
  readonly value: () => string;
  /** エディタを片付ける。 */
  readonly destroy: () => void;
};

/** 変更を送り合う、2つのエディタ。 */
type Pair = {
  /** 取り消しの履歴を持つエディタ。 */
  readonly owner: EditorView;
  /** 履歴を持たず、取り消しを、もう片方に頼むエディタ。 */
  readonly follower: EditorView;
};

const shared: Extension = [markdownLanguage.extension, EditorView.lineWrapping];

const relay = (
  transactions: readonly Transaction[],
  target: EditorView,
): void => {
  for (const transaction of transactions) {
    const spec = relayOf(transaction);

    if (spec !== undefined) {
      target.dispatch(spec);
    }
  }
};

const onOwner = (command: StateCommand, pair: () => Pair) => (): boolean => {
  const { follower, owner } = pair();
  const applied: Transaction[] = [];

  const ran = command({
    state: owner.state,
    dispatch: (transaction) => {
      applied.push(transaction);
      owner.dispatch(transaction);
    },
  });

  const end = applied
    .map((transaction) => lastChangedEnd(transaction))
    .findLast((position) => position !== undefined);

  if (end !== undefined) {
    follower.dispatch({ selection: { anchor: end }, scrollIntoView: true });
  }

  return ran;
};

const HISTORY_INPUTS: Readonly<Record<string, StateCommand>> = {
  historyUndo: undo,
  historyRedo: redo,
};

const followerHistoryInput = (pair: () => Pair): Extension =>
  EditorView.domEventHandlers({
    beforeinput: (event) => {
      const command = HISTORY_INPUTS[event.inputType];

      if (command === undefined) {
        return false;
      }

      event.preventDefault();

      return onOwner(command, pair)();
    },
  });

const followerHistoryKeymap = (pair: () => Pair): KeyBinding[] => [
  { key: "Mod-z", run: onOwner(undo, pair), preventDefault: true },
  {
    key: "Mod-y",
    mac: "Mod-Shift-z",
    run: onOwner(redo, pair),
    preventDefault: true,
  },
  { linux: "Ctrl-Shift-z", run: onOwner(redo, pair), preventDefault: true },
];

/** ソースエディタと WYSIWYG エディタを作り、本文の変更を送り合わせる。 */
export const createMarkdownEditor = ({
  doc,
  onChange,
}: MarkdownEditorOptions): MarkdownEditor => {
  const pair = (): Pair => ({ owner: source, follower: wysiwyg });

  const source: EditorView = new EditorView({
    state: EditorState.create({
      doc,
      extensions: [
        shared,
        history(),
        keymap.of([...historyKeymap, ...defaultKeymap]),
      ],
    }),
    dispatchTransactions: (transactions, view) => {
      view.update(transactions);
      relay(transactions, wysiwyg);

      if (transactions.some((transaction) => transaction.docChanged)) {
        onChange?.();
      }
    },
  });

  const wysiwyg: EditorView = new EditorView({
    state: EditorState.create({
      doc,
      extensions: [
        shared,
        keymap.of([...followerHistoryKeymap(pair), ...defaultKeymap]),
        followerHistoryInput(pair),
      ],
    }),
    dispatchTransactions: (transactions, view) => {
      view.update(transactions);
      relay(transactions, source);
    },
  });

  return {
    source: source.dom,
    wysiwyg: wysiwyg.dom,
    value: () => source.state.sliceDoc(),
    destroy: () => {
      source.destroy();
      wysiwyg.destroy();
    },
  };
};
