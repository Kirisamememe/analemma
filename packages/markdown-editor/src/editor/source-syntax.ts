import { syntaxTree } from "@codemirror/language";
import type { EditorState } from "@codemirror/state";
import {
  Decoration,
  type DecorationSet,
  type EditorView,
  ViewPlugin,
  type ViewUpdate,
} from "@codemirror/view";

import { QUOTE_BLOCK } from "@analemma/markdown-parser/syntax";

import type { StyleLook } from "../wysiwyg/looks/look";
import type { Span } from "../wysiwyg/looks/planning";

const mark = "mde-syntax-mark";
const heading = "mde-syntax-heading";
const emphasis = "mde-syntax-emphasis";
const link = "mde-syntax-link";
const url = "mde-syntax-url";
const code = "mde-syntax-code";

const byNode: Readonly<Record<string, string>> = {
  ATXHeading1: heading,
  ATXHeading2: heading,
  ATXHeading3: heading,
  ATXHeading4: heading,
  ATXHeading5: heading,
  ATXHeading6: heading,
  SetextHeading1: heading,
  SetextHeading2: heading,
  HeaderMark: mark,
  Emphasis: emphasis,
  StrongEmphasis: emphasis,
  Strikethrough: emphasis,
  EmphasisMark: mark,
  StrikethroughMark: mark,
  [QUOTE_BLOCK]: "mde-syntax-quote",
  QuoteMark: mark,
  ListMark: mark,
  TaskMarker: mark,
  Link: link,
  Image: link,
  LinkMark: mark,
  LinkLabel: url,
  URL: url,
  InlineCode: code,
  CodeMark: mark,
  CodeInfo: code,
  DirectiveMark: mark,
  DirectiveName: "mde-syntax-directive",
  DirectiveAttributes: url,
};

/** 表示範囲にある Markdown の記法に、文字の色を付ける。 */
export const sourceMarks = (
  state: EditorState,
  ranges: readonly Span[],
): StyleLook[] => {
  const tree = syntaxTree(state);
  const marks: StyleLook[] = [];

  for (const range of ranges) {
    const add = (name: string, span: Span): void => {
      const from = Math.max(range.from, span.from);
      const to = Math.min(range.to, span.to);

      if (from < to) {
        marks.push({ kind: "style", name, from, to });
      }
    };

    tree.iterate({
      from: range.from,
      to: range.to,
      enter: ({ from, name, to }) => {
        const style = byNode[name];

        if (style !== undefined) {
          add(style, { from, to });
        } else if (name === "DirectiveLabel") {
          add(mark, { from, to: from + 1 });
          add(mark, { from: to - 1, to });
        }
      },
    });
  }

  return marks;
};

const visibleMarks = (view: EditorView): DecorationSet =>
  Decoration.set(
    sourceMarks(view.state, view.visibleRanges).map(({ name, from, to }) =>
      Decoration.mark({ class: name }).range(from, to),
    ),
    true,
  );

export const sourceSyntax = ViewPlugin.define(
  (view) => {
    const plugin = {
      decorations: visibleMarks(view),
      update: (update: ViewUpdate): void => {
        if (
          update.docChanged ||
          update.viewportChanged ||
          syntaxTree(update.startState) !== syntaxTree(update.state)
        ) {
          plugin.decorations = visibleMarks(update.view);
        }
      },
    };

    return plugin;
  },
  { decorations: (plugin) => plugin.decorations },
);
