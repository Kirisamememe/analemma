import type { EditorView } from "@codemirror/view";

import { drawnRow } from "../wysiwyg/tables/drawn-row";

/** 画面での縦の範囲。 */
export type Extent = {
  /** 上端。 */
  readonly top: number;
  /** 下端。 */
  readonly bottom: number;
};

/** 高さを測る所。 */
export type Place = {
  /** 本文の中の位置。 */
  readonly position: number;
  /** 折り返しの境目での、前の行(-1)と後ろの行(1)のどちらか。 */
  readonly side?: -1 | 1;
};

const centerOf = ({ bottom, top }: Extent): number => (top + bottom) / 2;

/** 本文の位置がある行のブロックの、画面での縦の範囲を返す。 */
export const blockExtent = (view: EditorView, position: number): Extent => {
  const block = view.lineBlockAt(position);
  const top = view.documentTop + block.top;

  return { top, bottom: top + block.height };
};

const lineElement = (
  view: EditorView,
  position: number,
): HTMLElement | undefined => {
  const { node } = view.domAtPos(position);
  const element = node instanceof HTMLElement ? node : node.parentElement;

  return element?.closest<HTMLElement>(".cm-line") ?? undefined;
};

/** エディタが画面に出ているかを返す。 */
export const isShown = ({ scrollDOM }: EditorView): boolean =>
  scrollDOM.clientHeight > 0;

/** 本文の位置が画面に描かれているかを返す。 */
export const isDrawn = ({ viewport }: EditorView, position: number): boolean =>
  position >= viewport.from && position <= viewport.to;

/** 本文の位置がある行の、文字と画像の、画面での縦の範囲を返す。 */
export const lineExtent = (view: EditorView, position: number): Extent => {
  const row = drawnRow(view, position);

  if (row !== undefined) {
    return row.getBoundingClientRect();
  }

  const line =
    isDrawn(view, position) && !Array.isArray(view.lineBlockAt(position).type)
      ? lineElement(view, position)
      : undefined;

  if (line === undefined) {
    return blockExtent(view, position);
  }

  const { bottom, top } = line.getBoundingClientRect();
  const padding = getComputedStyle(line).paddingTop.replace("px", "");

  return { top: top + Number(padding), bottom };
};

/** 本文の位置がある、折り返した後の画面の行の、縦の中心を返す。 */
export const rowCenter = (
  view: EditorView,
  { position, side = 1 }: Place,
): number =>
  centerOf(
    drawnRow(view, position)?.getBoundingClientRect() ??
      view.coordsAtPos(position, side) ??
      blockExtent(view, position),
  );
