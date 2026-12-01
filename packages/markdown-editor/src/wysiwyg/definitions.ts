import { syntaxTree } from "@codemirror/language";
import { type EditorState, StateField } from "@codemirror/state";

/** 本文に書いてある、定義の名前。 */
export type Definitions = {
  /** 参照リンクの定義の名前。 */
  readonly links: ReadonlySet<string>;
  /** 脚注の定義の名前。 */
  readonly footnotes: ReadonlySet<string>;
};

const CONTAINERS = new Set([
  "Document",
  "Blockquote",
  "BulletList",
  "OrderedList",
  "ListItem",
  "FootnoteDefinition",
]);

const WHITESPACE = /[\t\n\r ]+/gv;
const EDGE_SPACE = /^ | $/gv;
const FOOTNOTE_PREFIX = "[^".length;
const FOOTNOTE_SUFFIX = "]:".length;

/** 定義の名前を、大文字と小文字や空白の違いを除いた、比べるための形にする。 */
export const normalizeLabel = (label: string): string =>
  label
    .replaceAll(WHITESPACE, " ")
    .replaceAll(EDGE_SPACE, "")
    .toLowerCase()
    .toUpperCase();

/** 本文の全体から、定義の名前を集める。 */
export const collectDefinitions = (state: EditorState): Definitions => {
  const links = new Set<string>();
  const footnotes = new Set<string>();

  syntaxTree(state).iterate({
    enter: (node) => {
      if (node.name === "LinkReference") {
        const label = node.node.getChild("LinkLabel");

        links.add(
          normalizeLabel(
            label === null ? "" : state.sliceDoc(label.from + 1, label.to - 1),
          ),
        );
      }

      if (node.name === "FootnoteLabel") {
        footnotes.add(
          normalizeLabel(
            state.sliceDoc(
              node.from + FOOTNOTE_PREFIX,
              node.to - FOOTNOTE_SUFFIX,
            ),
          ),
        );
      }

      return CONTAINERS.has(node.name);
    },
  });

  return { links, footnotes };
};

/** 本文に書いてある定義の名前を持つ、エディタの状態の field。 */
export const definitions = StateField.define<Definitions>({
  create: collectDefinitions,
  update: (value, transaction) =>
    syntaxTree(transaction.state) === syntaxTree(transaction.startState)
      ? value
      : collectDefinitions(transaction.state),
});
