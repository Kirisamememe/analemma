import { InlineContext, type Line, type MarkdownConfig } from "@lezer/markdown";

import { inlineParser } from "./inline-parser";

const LABEL = /^\[\^(?:\\[\[\\\]]|\\(?![\[\\\]])|[^\t\n\r \[\\\]])+\]/v;
const LINK_TAIL = /^(?:\(|\[(?!\]))/v;
const CONTINUATION_INDENT = 4;
const EXCLAMATION_MARK = 33;
const OPENING_BRACKET = 91;
const CLOSING_BRACKET = 93;
const CARET = 94;

const labelIn = (text: string): string | undefined => LABEL.exec(text)?.[0];

const mayContinueImage = (tail: string): boolean =>
  LINK_TAIL.test(tail) && labelIn(tail) === undefined;

const isBeforeLabel = (cx: InlineContext, pos: number): boolean =>
  cx.char(pos + 1) === OPENING_BRACKET &&
  cx.char(pos + 2) === CARET &&
  labelIn(cx.slice(pos + 1, cx.end)) !== undefined;

/** インラインの解析の文脈と、調べる delimiter の index の範囲。 */
type DelimiterSpan = {
  /** インラインの解析の文脈。 */
  readonly cx: InlineContext;
  /** 調べ始める index。 */
  readonly from: number;
  /** 調べる範囲の終わりの index(この index は含まない)。 */
  readonly to: number;
};

const hasDeadLinkStart = ({ cx, from, to }: DelimiterSpan): boolean => {
  for (let index = from; index < to; index += 1) {
    if (cx.getDelimiterAt(index)?.type === InlineContext.linkStart) {
      return true;
    }
  }

  return false;
};

const dropInnermostBracket = (cx: InlineContext, pos: number): number => {
  const link = cx.findOpeningDelimiter(InlineContext.linkStart) ?? -1;
  const image = cx.findOpeningDelimiter(InlineContext.imageStart) ?? -1;
  const index = Math.max(link, image);
  const opening = cx.getDelimiterAt(index);

  if (
    opening === null ||
    (image > link &&
      hasDeadLinkStart({
        cx,
        from: image + 1,
        to: image + 1 + pos - opening.to,
      }))
  ) {
    return -1;
  }

  for (const element of cx.takeContent(index)) {
    cx.addElement(element);
  }

  return pos + 1;
};

const markerLengthAt = (line: Line): number | undefined => {
  if (
    line.next !== OPENING_BRACKET ||
    line.indent >= line.baseIndent + CONTINUATION_INDENT
  ) {
    return undefined;
  }

  const rest = line.text.slice(line.pos);
  const label = labelIn(rest);

  return label !== undefined && rest.startsWith(":", label.length)
    ? label.length + 1
    : undefined;
};

/** 脚注の参照(`[^名前]`)と、脚注の定義(`[^名前]: 中身`)を読む拡張。 */
export const footnotes: MarkdownConfig = {
  defineNodes: [
    {
      name: "FootnoteDefinition",
      block: true,
      composite: (_cx, line) => {
        if (
          line.indent < line.baseIndent + CONTINUATION_INDENT &&
          line.next > -1
        ) {
          return false;
        }

        line.moveBaseColumn(line.baseIndent + CONTINUATION_INDENT);

        return true;
      },
    },
    { name: "FootnoteLabel" },
    { name: "FootnoteReference" },
  ],
  parseBlock: [
    {
      name: "FootnoteDefinition",
      before: "LinkReference",
      endLeaf: (_cx, line) => markerLengthAt(line) !== undefined,
      parse: (cx, line) => {
        const length = markerLengthAt(line);

        if (length === undefined) {
          return false;
        }

        const start = cx.lineStart + line.pos;

        cx.startComposite("FootnoteDefinition", line.pos, CONTINUATION_INDENT);
        cx.addElement(cx.elt("FootnoteLabel", start, start + length));
        line.moveBase(line.skipSpace(line.pos + length));

        return null;
      },
    },
  ],
  parseInline: [
    inlineParser({
      name: "FootnoteReference",
      before: "Link",
      starts: [EXCLAMATION_MARK, OPENING_BRACKET],
      read: ({ cx, next, pos }) => {
        const start = next === EXCLAMATION_MARK ? pos + 1 : pos;

        const label =
          cx.char(start) === OPENING_BRACKET && cx.char(start + 1) === CARET
            ? labelIn(cx.slice(start, cx.end))
            : undefined;

        if (label === undefined) {
          return -1;
        }

        const end = start + label.length;

        return start > pos && mayContinueImage(cx.slice(end, cx.end))
          ? -1
          : cx.addElement(cx.elt("FootnoteReference", start, end));
      },
    }),
    inlineParser({
      name: "BracketBeforeFootnote",
      before: "LinkEnd",
      starts: [CLOSING_BRACKET],
      read: ({ cx, pos }) =>
        isBeforeLabel(cx, pos) ? dropInnermostBracket(cx, pos) : -1,
    }),
  ],
};
