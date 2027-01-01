import { tableContent } from "@analemma/markdown-parser";
import {
  markdownSyntax,
  type Definitions,
} from "@analemma/markdown-parser/syntax";

import type { BlockContext } from "../blocks/block-context";
import { cellRuns, type Run } from "./table-runs";

/** 表を描く元になるもの。 */
export type TableMaterial = {
  /** 表を囲む引用と箇条書き。 */
  readonly context?: BlockContext | undefined;
  /** 表の記法。 */
  readonly source: string;
  /** 本文に書いてある、定義の名前。 */
  readonly names: Definitions;
};

/** 表の列の寄せ方。 */
export type Align = "center" | "left" | "none" | "right";

/** 表の1行の、列の数にそろえたセルの中身。 */
export type RowCells = readonly (readonly Run[])[];

/** 表の描画に使うデータ。 */
export type Drawing = {
  /** 表の記法。 */
  readonly source: string;
  /** 列の寄せ方。 */
  readonly aligns: readonly Align[];
  /** 見出しの行から順に並べた行。 */
  readonly rows: readonly RowCells[];
};

/** 描く行。 */
export type RowDrawing = {
  /** 表の描画に使うデータ。 */
  readonly drawing: Drawing;
  /** 描く行のセルの中身。 */
  readonly row: RowCells;
  /** 行の記法。 */
  readonly line: string;
};

/** 描いた表の中身の行の、変更前と変更後の記法。 */
export type BodyChange = {
  /** 見出しの行と、区切りの行の記法。 */
  readonly head: string;
  /** 描画済みの中身の行の記法。 */
  readonly previous: readonly string[];
  /** 新しい中身の行の記法。 */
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

/** 表の記法から、表の描画に使うデータを作る。 */
export const drawingOf = ({
  names,
  source,
}: TableMaterial): Drawing | undefined => {
  const table = markdownSyntax
    .parseFragment(source, names.links)
    .topNode.getChild("Table");

  if (table === null) {
    return undefined;
  }

  const content = tableContent(table, { source, names });
  const aligns = content.align ?? [];

  return {
    source,
    aligns: aligns.map((align) => align ?? "none"),
    rows: content.children.map(({ children }) =>
      Array.from({ length: aligns.length }, (_, index) =>
        cellRuns(children[index]?.children ?? [], source),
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
  const [, row] = drawing?.rows ?? [];

  return drawing === undefined || row === undefined
    ? undefined
    : { drawing, row, line };
};

/** 中身の行の変更前と変更後の記法から、入れ替える範囲と描く行を決める。 */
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
