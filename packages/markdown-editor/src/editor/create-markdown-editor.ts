import {
  defaultKeymap,
  history,
  historyKeymap,
  redo,
  redoDepth,
  undo,
  undoDepth,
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
import { blockInsertion } from "./commands/block-insertion";
import { firstHeadingChange, firstHeadingText } from "./commands/first-heading";
import { formatToggle, type InlineFormat } from "./commands/format-toggle";
import { type HeadingLevel, headingChange } from "./commands/heading-change";
import { type LinkInput, linkInsertion } from "./commands/link-insertion";
import { type ListKind, listToggle } from "./commands/list-toggle";
import { quoteToggle } from "./commands/quote-toggle";
import { indentKeys } from "./indent-keys";
import { markKeys } from "./mark-keys";
import { markdownLanguage } from "./markdown-language";
import { sourceSyntax } from "./source-syntax";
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
  /** 両方のエディタの下の端に重ねて、本文を覆う要素を返す関数。 */
  readonly coveredBottom?: () => Element | null;
  /** エディタの見た目の style 要素に付ける、CSP の nonce。 */
  readonly cspNonce?: string;
};

/** 本文のエディタ。 */
export type MarkdownEditor = {
  /** ソースエディタの要素。 */
  readonly source: HTMLElement;
  /** WYSIWYG エディタの要素。 */
  readonly wysiwyg: HTMLElement;
  /** 今の本文を返す。 */
  readonly value: () => string;
  /** 本文の長さ(UTF-16 の単位の数)を、本文を文字列にせずに返す。 */
  readonly length: () => number;
  /** 本文が、最後に保存した本文と違うかを返す。 */
  readonly isChanged: () => boolean;
  /** 保存した本文を知らせる。 */
  readonly markSaved: (saved: string) => void;
  /** 選んだ範囲を行内の書式で囲むか、囲まれていれば記号を外す。 */
  readonly toggleFormat: (format: InlineFormat) => void;
  /** 選んだ範囲をリンクに置き換える。 */
  readonly insertLink: (input: LinkInput) => void;
  /** 最後に操作したエディタに、選択を変えずにフォーカスを移す。 */
  readonly focus: () => void;
  /** 最後に操作したエディタで選んでいる文字を返す。 */
  readonly selectedText: () => string;
  /** 最後に操作したエディタの、カーソルのある行か、その行を含むブロックの隣に、ブロックを差し込む。 */
  readonly insertBlock: (block: string) => void;
  /** 本文の最初の H1 の文字を、平文で返す。 */
  readonly firstHeading: () => string | null;
  /** 本文の最初の H1 を、平文のタイトルに書き換える。 */
  readonly setFirstHeading: (title: string) => void;
  /** 本文の中の位置へ、カーソルを移す。 */
  readonly moveTo: (position: number) => void;
  /** 選んだ行を、引用にするか、すべてが引用なら1段外す。 */
  readonly toggleQuote: () => void;
  /** ソースエディタの行を折り返すかを切り替える。 */
  readonly setSourceWrapping: (isWrapping: boolean) => void;
  /** 選んだ行を、指定した種類の項目にするか、すべてがその項目なら記号を外す。 */
  readonly toggleList: (kind: ListKind) => void;
  /** directive の描き方を差し替える。 */
  readonly setDirectives: (directives: readonly DirectiveDrawing[]) => void;
  /** 選んだ行を、指定した深さの見出しか、段落(null)に変える。 */
  readonly setHeading: (level: HeadingLevel | null) => void;
  /** 取り消す。 */
  readonly undo: () => void;
  /** やり直す。 */
  readonly redo: () => void;
  /** 取り消せるかを返す。 */
  readonly canUndo: () => boolean;
  /** やり直せるかを返す。 */
  readonly canRedo: () => boolean;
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

const coveredBottomOf = (
  covering: (() => Element | null) | undefined,
): Extension =>
  covering === undefined
    ? []
    : EditorView.coveredMargins.of(() => {
        const element = covering();

        return element === null
          ? null
          : { bottom: element.getBoundingClientRect().top, elt: element };
      });

const focusKeepingSelection = (view: EditorView): void => {
  const { anchor, head } = view.state.selection.main;

  view.focus();

  const from = view.domAtPos(anchor);
  const to = view.domAtPos(head);

  view.dom.ownerDocument
    .getSelection()
    ?.setBaseAndExtent(from.node, from.offset, to.node, to.offset);
};

/** ソースエディタと WYSIWYG エディタを作り、本文の変更を送り合わせる。 */
export const createMarkdownEditor = ({
  coveredBottom,
  cspNonce = "",
  directives = [],
  doc,
  onChange,
  wrapsSource = true,
}: MarkdownEditorOptions): MarkdownEditor => {
  const covered = coveredBottomOf(coveredBottom);
  const nonce = EditorView.cspNonce.of(cspNonce);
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
        sourceSyntax,
        sourceTheme,
        covered,
        nonce,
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
        covered,
        nonce,
      ],
    }),
    dispatchTransactions: (transactions, view) => {
      view.update(transactions);

      dispatchAll(
        transactions.flatMap((transaction) =>
          source.hasFocus
            ? (relayOf(transaction) ?? [])
            : relayToOwner(transaction),
        ),
        source,
      );
    },
  });

  const saved = { text: source.state.doc };

  const operate = (
    specOf: (state: EditorState) => TransactionSpec | null,
  ): void => {
    const view = link.active();
    const spec = specOf(view.state);

    view.focus();

    if (spec !== null) {
      view.dispatch(spec);
      link.drive(view);
    }
  };

  const operateHistory = (command: StateCommand): void => {
    const view = link.active();

    view.focus();

    if (view === source) {
      command(source);
    } else {
      onOwner(command, pair)();
    }

    link.drive(view);
  };

  return {
    source: source.dom,
    wysiwyg: wysiwyg.dom,
    value: () => source.state.sliceDoc(),
    length: () => source.state.doc.length,
    isChanged: () => !source.state.doc.eq(saved.text),
    markSaved: (text) => {
      saved.text = source.state.toText(text);
    },
    toggleFormat: (format) => {
      operate((state) => formatToggle(state, format));
    },
    insertLink: (input) => {
      operate((state) => linkInsertion(state, input));
    },
    focus: () => {
      focusKeepingSelection(link.active());
    },
    selectedText: () => {
      const { state } = link.active();
      const { from, to } = state.selection.main;

      return state.sliceDoc(from, to);
    },
    insertBlock: (block) => {
      operate((state) => blockInsertion(state, block));
    },
    firstHeading: () => firstHeadingText(source.state),
    setFirstHeading: (title) => {
      const spec = firstHeadingChange(source.state, title);

      if (spec !== null) {
        source.dispatch(spec);
      }
    },
    moveTo: (position) => {
      operate(({ doc: { length } }) => {
        const anchor = Math.min(position, length);

        return {
          selection: { anchor },
          effects: EditorView.scrollIntoView(anchor, { y: "center" }),
        };
      });
    },
    toggleQuote: () => {
      operate((state) => quoteToggle(state));
    },
    setSourceWrapping: (isWrapping) => {
      source.dispatch({
        effects: wrapping.reconfigure(
          isWrapping ? EditorView.lineWrapping : [],
        ),
      });
    },
    toggleList: (kind) => {
      operate((state) => listToggle(state, kind));
    },
    setDirectives: (next) => {
      wysiwyg.dispatch({ effects: setDirectiveDrawings.of(next) });
    },
    setHeading: (level) => {
      operate((state) => headingChange(state, level));
    },
    undo: () => {
      operateHistory(undo);
    },
    redo: () => {
      operateHistory(redo);
    },
    canUndo: () => undoDepth(source.state) > 0,
    canRedo: () => redoDepth(source.state) > 0,
    destroy: () => {
      source.destroy();
      wysiwyg.destroy();
    },
  };
};
