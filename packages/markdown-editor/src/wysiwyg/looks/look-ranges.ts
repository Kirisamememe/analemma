import type { Span } from "./planning";

/** 見た目を作る範囲を決めるのに要る、エディタの表示の範囲と選択。 */
export type LookView = {
  /** 画面の近くに描いている範囲(`view.viewport`)。 */
  readonly viewport: Span;
  /** viewport のうち、置き換えられていない範囲(`view.visibleRanges`)。 */
  readonly visible: readonly Span[];
  /** 主な選択の、始まりと終わりの位置。 */
  readonly cursors: readonly number[];
  /** 本文の長さ。 */
  readonly length: number;
  /** 位置を含む行の範囲(`view.lineBlockAt`)。 */
  readonly lineAt: (position: number) => Span;
};

const contains = ({ from, to }: Span, position: number): boolean =>
  position >= from && position <= to;

const cursorLines = ({ cursors, lineAt, viewport }: LookView): Span[] => {
  const lines: Span[] = [];

  for (const position of cursors) {
    if (![viewport, ...lines].some((span) => contains(span, position))) {
      lines.push(lineAt(position));
    }
  }

  return lines;
};

const loneLines = (blocks: readonly Span[], length: number): Span[] => {
  const lines: Span[] = [];
  let end = -1;

  for (const { from, to } of [...blocks, { from: length + 1, to: length }]) {
    if (from === end + 2) {
      lines.push({ from: end + 1, to: end + 1 });
    }

    end = Math.max(end, to);
  }

  return lines;
};

const merged = (spans: readonly Span[]): Span[] => {
  const result: Span[] = [];

  for (const span of spans.toSorted((a, b) => a.from - b.from)) {
    const last = result.pop();

    if (last === undefined) {
      result.push(span);
    } else if (span.from <= last.to + 1) {
      result.push({ from: last.from, to: Math.max(last.to, span.to) });
    } else {
      result.push(last, span);
    }
  }

  return result;
};

/** CodeMirror が描く行を、すべて含む範囲を返す。 */
export const lookRanges = (view: LookView): Span[] => {
  const lines = cursorLines(view);
  const blocks = [view.viewport, ...lines].toSorted((a, b) => a.from - b.from);

  return merged([...view.visible, ...lines, ...loneLines(blocks, view.length)]);
};
