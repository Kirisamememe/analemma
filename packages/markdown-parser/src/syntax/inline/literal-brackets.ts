import { InlineContext, parser, type MarkdownConfig } from "@lezer/markdown";

import { normalizeLabel } from "../../parse/inline/references";
import { inlineParser } from "../inline-parser";

const OPEN_PAREN = 40;
const OPEN_BRACKET = 91;
const CLOSE_BRACKET = 93;
const MAX_LABEL_LENGTH = 999;
const TAIL_WINDOW = 256;
const EMPTY: ReadonlySet<string> = new Set();

/** 行の中で参照先を調べる角括弧。 */
type Bracket = {
  /** 行の中を読んでいる解析器の文脈。 */
  readonly cx: InlineContext;
  /** 角括弧内の文字の始まり。 */
  readonly start: number;
  /** 閉じる角括弧の位置。 */
  readonly close: number;
};

const suffix = parser.configure({
  parseInline: [
    {
      name: "EndOfLink",
      before: "Escape",
      parse: (...[cx, , pos]) => {
        if (pos === cx.offset) {
          return cx.addDelimiter(
            InlineContext.linkStart,
            pos,
            pos + 1,
            true,
            false,
          );
        }

        return pos === cx.offset + 1 ? -1 : cx.end;
      },
    },
  ],
});

const endOfTail = (cx: InlineContext, close: number): number => {
  const after = close + 1;
  const label = cx.char(after) === OPEN_BRACKET;

  const end = Math.min(
    cx.end,
    after + (label ? MAX_LABEL_LENGTH + 2 : TAIL_WINDOW),
  );

  const read = (to: number): number =>
    suffix.parseInline(cx.slice(close - 1, to), close - 1)[0]?.to ?? after;

  const found = read(end);

  return found > after || label || end === cx.end ? found : read(cx.end);
};

const hasTarget = (
  links: ReadonlySet<string>,
  { cx, start, close }: Bracket,
): boolean => {
  const after = close + 1;
  const next = cx.char(after);

  if (next === OPEN_PAREN || (next === OPEN_BRACKET && links.size > 0)) {
    const length = endOfTail(cx, close) - after;

    if (length > 0) {
      if (next === OPEN_PAREN) return true;

      if (length > 2) {
        return links.has(
          normalizeLabel(cx.slice(after + 1, after + length - 1)),
        );
      }
    }
  }

  return (
    links.size > 0 &&
    close - start <= MAX_LABEL_LENGTH &&
    links.has(normalizeLabel(cx.slice(start, close)))
  );
};

/** 参照先がない角括弧を、他のリンクや強調の区切りにせず本文の文字として読む。 */
export const literalBrackets = (links = EMPTY): MarkdownConfig => ({
  parseInline: [
    inlineParser({
      name: "UnresolvedReference",
      before: "LinkEnd",
      starts: [CLOSE_BRACKET],
      read: ({ cx, pos }) => {
        if (!("parts" in cx) || !Array.isArray(cx.parts)) {
          throw new TypeError(
            "@lezer/markdown does not expose inline delimiters",
          );
        }

        for (let index = cx.parts.length - 1; index >= 0; index -= 1) {
          const mark = cx.getDelimiterAt(index);

          if (
            mark?.type !== InlineContext.linkStart &&
            mark?.type !== InlineContext.imageStart
          ) {
            continue;
          }

          if (
            cx.findOpeningDelimiter(mark.type) !== index ||
            hasTarget(links, { cx, start: mark.to, close: pos })
          ) {
            return -1;
          }

          cx.parts.splice(index, 1);

          return pos + 1;
        }

        return -1;
      },
    }),
  ],
});
