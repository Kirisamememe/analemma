import { EditorState } from "@codemirror/state";

import type { Definitions } from "@analemma/markdown-parser/syntax";

import { markdownLanguage } from "../../editor/markdown-language";
import { planInlineLooks } from "../looks/plan-looks";
import { indexLooks, type LookIndex } from "./table-runs";
import { readTable, type TableRow, type TableShape } from "./table-shape";

/** 表を描く元になるもの。 */
export type TableMaterial = {
  /** 表の記法。 */
  readonly source: string;
  /** 本文に書いてある、定義の名前。 */
  readonly names: Definitions;
};

/** 表を描く材料。 */
export type Drawing = {
  /** 表の記法。 */
  readonly source: string;
  /** 表の形。 */
  readonly shape: TableShape;
  /** 表の記法に重ねる見た目。 */
  readonly looks: LookIndex;
};

/** 描く行。 */
export type RowDrawing = {
  /** 表を描く材料。 */
  readonly drawing: Drawing;
  /** 描く行。 */
  readonly row: TableRow;
  /** 行の記法。 */
  readonly line: string;
};

/** 描いた表の、中身の行の、前と後の記法。 */
export type BodyChange = {
  /** 見出しの行と、区切りの行の記法。 */
  readonly head: string;
  /** 今、描いてある、中身の行の記法。 */
  readonly previous: readonly string[];
  /** 新しい、中身の行の記法。 */
  readonly next: readonly string[];
  /** 本文に書いてある、定義の名前。 */
  readonly names: Definitions;
};

/** 描いた表の、中身の行の入れ替え。 */
export type BodyPatch = {
  /** 初めから、そのまま残す行の数。 */
  readonly start: number;
  /** 残す行の後ろで、除く行の数。 */
  readonly removed: number;
  /** 除いた所に、入れる行。 */
  readonly rows: readonly RowDrawing[];
};

/** 見出しと区切りの行と、中身の行に分けた、表の記法。 */
export type TableLines = {
  /** 見出しの行と、区切りの行の記法。 */
  readonly head: string;
  /** 中身の行の記法。 */
  readonly body: readonly string[];
};

const HEAD_LINES = 2;

/** 表の記法から、表を描く材料を作る。 */
export const drawingOf = ({
  names,
  source,
}: TableMaterial): Drawing | undefined => {
  const shape = readTable(source);

  return shape === undefined
    ? undefined
    : {
        source,
        shape,
        looks: indexLooks(
          planInlineLooks(
            EditorState.create({
              doc: source,
              extensions: [markdownLanguage.extension],
            }),
            names,
          ),
        ),
      };
};

/** 表の記法を、見出しと区切りの行と、中身の行に分ける。 */
export const splitTable = (source: string): TableLines => {
  const lines = source.split("\n");

  return {
    head: lines.slice(0, HEAD_LINES).join("\n"),
    body: lines.slice(HEAD_LINES),
  };
};

const sameFromStart = (
  previous: readonly string[],
  next: readonly string[],
): number => {
  const differs = previous.findIndex((line, index) => line !== next[index]);

  return differs === -1 ? Math.min(previous.length, next.length) : differs;
};

const rowOf = (
  line: string,
  { head, names }: BodyChange,
): RowDrawing | undefined => {
  const drawing = drawingOf({ source: `${head}\n${line}`, names });
  const row = drawing?.shape.rows[0];

  return drawing === undefined || row === undefined
    ? undefined
    : { drawing, row, line };
};

/** 中身の行の、前と後の記法から、入れ替える範囲と、描く行を決める。 */
export const bodyPatch = (change: BodyChange): BodyPatch | undefined => {
  const { next, previous } = change;
  const start = sameFromStart(previous, next);

  const end = sameFromStart(
    previous.slice(start).toReversed(),
    next.slice(start).toReversed(),
  );

  const rows = next
    .slice(start, next.length - end)
    .map((line) => rowOf(line, change));

  return rows.includes(undefined)
    ? undefined
    : {
        start,
        removed: previous.length - start - end,
        rows: rows.flatMap((row) => row ?? []),
      };
};
