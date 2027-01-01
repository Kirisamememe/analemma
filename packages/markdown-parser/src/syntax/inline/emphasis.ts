import {
  type DelimiterType,
  InlineContext,
  type MarkdownConfig,
} from "@lezer/markdown";
import {
  classifyCharacter,
  classifyPrecedingCharacter,
  isCjk,
  isCjkOrIvs,
  isIvs,
  isNonCjkPunctuation,
  isSpaceOrPunctuation,
  isUnicodeWhitespace,
} from "micromark-extension-cjk-friendly-util";

import { inlineParser } from "../inline-parser";

/** 記号の並びの、本文の中の範囲。 */
type Run = {
  /** インラインの解析の文脈。 */
  readonly cx: InlineContext;
  /** 並びの始まり。 */
  readonly from: number;
  /** 並びの終わり。 */
  readonly to: number;
};

/** 文字の分類。 */
type Category = ReturnType<typeof classifyCharacter>;

/** 記号の並びの、前後の文字。 */
type Surroundings = {
  /** 直前の文字のコードポイント。 */
  readonly previous: number | null;
  /** 直後の文字のコードポイント。 */
  readonly next: number | null;
  /** 直前の文字の分類(異体字セレクタは、その前の文字で読み替える)。 */
  readonly before: Category;
  /** 読み替える前の、直前の文字の分類。 */
  readonly rawBefore: Category;
  /** 直後の文字の分類。 */
  readonly after: Category;
};

/** 記号の並びが、開く側と閉じる側になれるか。 */
type Sides = {
  /** 開く側になれるか。 */
  readonly open: boolean;
  /** 閉じる側になれるか。 */
  readonly close: boolean;
};

const ASTERISK = 42;
const UNDERSCORE = 95;
const TILDE = 126;
const STRIKETHROUGH_SIZE = 2;
const HIGH_SURROGATE = /^[\uD800-\uDBFF]$/v;
const LOW_SURROGATE = /^[\uDC00-\uDFFF]$/v;
const BMP_MAX = 0xff_ff;

const STRIKETHROUGH: DelimiterType = {
  resolve: "Strikethrough",
  mark: "StrikethroughMark",
};

const isEmphasisMarker = (code: number | null): boolean =>
  code === ASTERISK || code === UNDERSCORE;

const runEnd = (cx: InlineContext, from: number): number => {
  const marker = cx.char(from);
  let to = from + 1;

  while (cx.char(to) === marker) {
    to += 1;
  }

  return to;
};

const codePointBefore = (cx: InlineContext, to: number): number | null => {
  if (to <= cx.offset) {
    return null;
  }

  const pair = cx.slice(Math.max(cx.offset, to - 2), to);

  return pair.length === 2 &&
    HIGH_SURROGATE.test(pair.charAt(0)) &&
    LOW_SURROGATE.test(pair.charAt(1))
    ? (pair.codePointAt(0) ?? null)
    : cx.char(to - 1);
};

const surroundingsOf = ({ cx, from, to }: Run): Surroundings => {
  const previous = codePointBefore(cx, from);
  const width = previous !== null && previous > BMP_MAX ? 2 : 1;
  const next = cx.slice(to, to + 2).codePointAt(0) ?? null;
  const rawBefore = classifyCharacter(previous);

  return {
    previous,
    next,
    rawBefore,
    before: classifyPrecedingCharacter(
      rawBefore,
      () => codePointBefore(cx, from - width),
      previous,
    ),
    after: classifyCharacter(next),
  };
};

const emphasisSides = ({
  after,
  before,
  next,
  previous,
}: Surroundings): Sides => {
  const punctuationBefore = isNonCjkPunctuation(before);
  const punctuationAfter = isNonCjkPunctuation(after);

  const boundaryBefore =
    punctuationBefore ||
    isUnicodeWhitespace(before) ||
    isEmphasisMarker(previous);

  const boundaryAfter =
    punctuationAfter || isUnicodeWhitespace(after) || isEmphasisMarker(next);

  return {
    open:
      !boundaryAfter ||
      (punctuationAfter && (boundaryBefore || isCjkOrIvs(before))) ||
      next === TILDE,
    close:
      !boundaryBefore ||
      (punctuationBefore && (boundaryAfter || isCjk(after))) ||
      previous === TILDE,
  };
};

const underscoreSides = (around: Surroundings): Sides => {
  const { close, open } = emphasisSides(around);

  return {
    open: open && (isSpaceOrPunctuation(around.before) || !close),
    close: close && (isSpaceOrPunctuation(around.after) || !open),
  };
};

const strikethroughSides = ({
  after,
  before,
  rawBefore,
}: Surroundings): Sides => {
  const boundaryBefore =
    isNonCjkPunctuation(before) || isUnicodeWhitespace(before);

  const boundaryAfter =
    isNonCjkPunctuation(after) || isUnicodeWhitespace(after);

  return {
    open:
      !boundaryAfter ||
      (isNonCjkPunctuation(after) &&
        (boundaryBefore || isCjk(before) || isIvs(rawBefore))),
    close:
      !boundaryBefore ||
      (isNonCjkPunctuation(rawBefore) && (boundaryAfter || isCjk(after))),
  };
};

/** 和文の約物に隣り合う強調と取り消し線の記号も、開始・終了の記号として認識する拡張。 */
export const cjkFriendlyEmphasis: MarkdownConfig = {
  parseInline: [
    inlineParser({
      name: "Emphasis",
      starts: [ASTERISK, UNDERSCORE],
      read: ({ cx, next, pos }) => {
        const to = runEnd(cx, pos);
        const around = surroundingsOf({ cx, from: pos, to });

        const { close, open } =
          next === ASTERISK ? emphasisSides(around) : underscoreSides(around);

        return cx.addDelimiter(
          next === ASTERISK
            ? InlineContext.emphasisAsterisk
            : InlineContext.emphasisUnderscore,
          pos,
          to,
          open,
          close,
        );
      },
    }),
    inlineParser({
      name: "Strikethrough",
      starts: [TILDE],
      read: ({ cx, pos }) => {
        const to = runEnd(cx, pos);

        if (to - pos !== STRIKETHROUGH_SIZE) {
          return to;
        }

        const { close, open } = strikethroughSides(
          surroundingsOf({ cx, from: pos, to }),
        );

        return cx.addDelimiter(STRIKETHROUGH, pos, to, open, close);
      },
    }),
  ],
};
