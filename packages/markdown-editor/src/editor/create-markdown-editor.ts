import {
  defaultKeymap,
  history,
  historyKeymap,
  redo,
  undo,
} from "@codemirror/commands";
import {
  Compartment,
  EditorState,
  type Extension,
  type StateCommand,
  type TransactionSpec,
} from "@codemirror/state";
import {
  EditorView,
  type KeyBinding,
  keymap,
  lineNumbers,
} from "@codemirror/view";

import { cursorLink, type Views } from "../cursor-link/cursor-link";
import {
  type DirectiveDrawing,
  directiveDrawings,
  setDirectiveDrawings,
} from "../wysiwyg/figures/directive-drawings";
import { wysiwygFigures } from "../wysiwyg/figures/figure-blocks";
import { wysiwygTables } from "../wysiwyg/tables/table-blocks";
import { wysiwygLooks } from "../wysiwyg/wysiwyg-looks";
import { wysiwygTheme } from "../wysiwyg/wysiwyg-theme";
import { indentKeys } from "./indent-keys";
import { markKeys } from "./mark-keys";
import { markdownLanguage } from "./markdown-language";
import { sourceTheme } from "./source-theme";
import { relayOf, relayToOwner } from "./text-relay";

/** `createMarkdownEditor` に渡すもの。 */
export type MarkdownEditorOptions = {
  /** 最初の本文。 */
  readonly doc: string;
  /** 本文が変わるたびに呼ぶ関数。 */
  readonly onChange?: () => void;
  /** leaf の directive(`::名前`)の描き方。 */
  readonly directives?: readonly DirectiveDrawing[];
  /** ソースエディタの行を折り返すか。 */
  readonly wrapsSource?: boolean;
};

/** 本文のエディタ。 */
export type MarkdownEditor = {
  /** ソースエディタの要素。 */
  readonly source: HTMLElement;
  /** WYSIWYG エディタの要素。 */
  readonly wysiwyg: HTMLElement;
  /** 今の本文を返す。 */
  readonly value: () => string;
  /** ソースエディタの行を折り返すかを切り替える。 */
  readonly setSourceWrapping: (isWrapping: boolean) => void;
  /** directive の描き方を差し替える。 */
  readonly setDirectives: (directives: readonly DirectiveDrawing[]) => void;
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

const shared: Extension = [markdownLanguage.extension, indentKeys, markKeys];

const dispatchAll = (
  specs: readonly TransactionSpec[],
  target: EditorView,
): void => {
  for (const spec of specs) {
    target.dispatch(spec);
  }
};

const onOwner = (command: StateCommand, pair: () => Pair) => (): boolean => {
  const { follower, owner } = pair();
  const ran = command(owner);

  if (ran) {
    follower.dispatch({
      selection: owner.state.selection,
      scrollIntoView: true,
    });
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
  directives = [],
  doc,
  onChange,
  wrapsSource = true,
}: MarkdownEditorOptions): MarkdownEditor => {
  const wrapping = new Compartment();
  const pair = (): Pair => ({ owner: source, follower: wysiwyg });
  const link = cursorLink((): Views => ({ source, wysiwyg }));

  const source: EditorView = new EditorView({
    state: EditorState.create({
      doc,
      extensions: [
        shared,
        history(),
        keymap.of([...historyKeymap, ...defaultKeymap]),
        lineNumbers(),
        wrapping.of(wrapsSource ? EditorView.lineWrapping : []),
        link.source,
        sourceTheme,
      ],
    }),
    dispatchTransactions: (transactions, view) => {
      view.update(transactions);

      dispatchAll(
        transactions.flatMap((transaction) => relayOf(transaction) ?? []),
        wysiwyg,
      );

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
        EditorView.lineWrapping,
        wysiwygLooks(),
        wysiwygTables(),
        wysiwygFigures(),
        directiveDrawings.init(() => directives),
        link.wysiwyg,
        wysiwygTheme,
      ],
    }),
    dispatchTransactions: (transactions, view) => {
      view.update(transactions);

      dispatchAll(
        transactions.flatMap((transaction) => relayToOwner(transaction)),
        source,
      );
    },
  });

  return {
    source: source.dom,
    wysiwyg: wysiwyg.dom,
    value: () => source.state.sliceDoc(),
    setSourceWrapping: (isWrapping) => {
      source.dispatch({
        effects: wrapping.reconfigure(
          isWrapping ? EditorView.lineWrapping : [],
        ),
      });
    },
    setDirectives: (next) => {
      wysiwyg.dispatch({ effects: setDirectiveDrawings.of(next) });
    },
    destroy: () => {
      source.destroy();
      wysiwyg.destroy();
    },
  };
};
