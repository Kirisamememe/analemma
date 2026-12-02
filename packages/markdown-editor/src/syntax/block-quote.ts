import type {
  BlockContext,
  Element,
  Line,
  MarkdownConfig,
} from "@lezer/markdown";

/** 引用のブロックを表すノードの名前。 */
export const QUOTE_BLOCK = "QuoteBlock";

const QUOTE = 62;

const markOf = (context: BlockContext, line: Line): Element => {
  const from = context.lineStart + line.pos;

  return context.elt("QuoteMark", from, from + 1);
};

const skipMark = (line: Line): void => {
  const after = line.pos + 1;
  const blank = line.text[after];

  if (blank === "\t") {
    line.moveBaseColumn(line.indent + 2);
  } else {
    line.moveBase(blank === " " ? after + 1 : after);
  }
};

/** 引用の記号の後ろの空白を桁で読む拡張。 */
export const blockQuote: MarkdownConfig = {
  defineNodes: [
    {
      name: QUOTE_BLOCK,
      composite: (context, line) => {
        if (line.next !== QUOTE) {
          return false;
        }

        line.addMarker(markOf(context, line));
        skipMark(line);

        return true;
      },
    },
  ],
  parseBlock: [
    {
      name: "Blockquote",
      parse: (context, line) => {
        if (line.next !== QUOTE) {
          return false;
        }

        context.startComposite(QUOTE_BLOCK, line.pos);
        context.addElement(markOf(context, line));
        skipMark(line);

        return null;
      },
    },
  ],
};
