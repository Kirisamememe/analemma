import type { Extension } from "@codemirror/state";
import { EditorView, type ViewUpdate } from "@codemirror/view";

import { isDrawn, isShown, rowCenter } from "./rows";

/** 押した場所。 */
export type Press = {
  /** 押した所の、本文の中の位置。 */
  readonly position: number;
  /** 押したときの、その行の、画面での縦の中心。 */
  readonly center: number;
};

/** 2つのエディタをそろえる基準。 */
export type Anchor = {
  /** 管理者が操作しているエディタ。 */
  readonly driver: EditorView;
  /** そろえる側のエディタ。 */
  readonly follower: EditorView;
  /** そろえる行を決める、本文の中の位置。 */
  readonly head: number;
  /** 折り返しの境目で、前の行(-1)と後ろの行(1)の、どちらにあるか。 */
  readonly side: -1 | 1;
  /** 操作しているエディタで、動かさずに保つ場所。 */
  readonly press: Press | undefined;
};

/** 2つのエディタの高さをそろえる処理。 */
export type Alignment = {
  /** 新しい基準でそろえる。 */
  readonly start: (anchor: Anchor) => void;
  /** そろえるのをやめる。 */
  readonly stop: () => void;
  /** 今の基準で、そろえ直す。 */
  readonly repeat: () => void;
  /** 2つのエディタに入れる拡張。 */
  readonly extension: Extension;
};

/** そろえている間に持つもの。 */
type AlignmentState = {
  /** 今の基準。 */
  anchor: Anchor | undefined;
  /** 描かせている途中の行を置く、画面での縦の位置。 */
  approaching: number | undefined;
};

const TOLERANCE = 1;

const boxOf = ({ scrollDOM }: EditorView): DOMRect =>
  scrollDOM.getBoundingClientRect();

const scrollBy = (view: EditorView, amount: number): void => {
  view.scrollDOM.scrollBy({ top: amount, behavior: "instant" });
  view.requestMeasure();
};

const isBeside = (left: DOMRect, right: DOMRect): boolean =>
  left.top < right.bottom && right.top < left.bottom;

const driverCenter = ({ driver, head, side }: Anchor): number =>
  rowCenter(driver, { position: head, side });

const wantedCenter = (anchor: Anchor): number => {
  const from = boxOf(anchor.driver);
  const to = boxOf(anchor.follower);

  return driverCenter(anchor) + (isBeside(from, to) ? 0 : to.top - from.top);
};

const keepFigureVisible = (
  { follower, head }: Anchor,
  amount: number,
): number => {
  const block = follower.lineBlockAt(head);

  return Array.isArray(block.type) &&
    block.height < follower.scrollDOM.clientHeight
    ? Math.min(amount, follower.documentTop + block.top - boxOf(follower).top)
    : amount;
};

const driverGap = ({ driver, press }: Anchor): number =>
  press === undefined || !isShown(driver)
    ? 0
    : rowCenter(driver, { position: press.position }) - press.center;

const followerGap = (anchor: Anchor): number => {
  const { driver, follower, head } = anchor;

  if (!isShown(driver) || !isShown(follower)) {
    return 0;
  }

  const { bottom, top } = boxOf(driver);
  const center = driverCenter(anchor);

  return center < top || center > bottom
    ? 0
    : keepFigureVisible(
        anchor,
        rowCenter(follower, { position: head }) - wantedCenter(anchor),
      );
};

/** 2つのエディタの高さをそろえる処理を作る。 */
export const createAlignment = (): Alignment => {
  const state: AlignmentState = { anchor: undefined, approaching: undefined };

  const approach = (anchor: Anchor): void => {
    const { follower, head } = anchor;

    state.approaching = wantedCenter(anchor);
    follower.dispatch({ effects: EditorView.scrollIntoView(head) });
    follower.coordsAtPos(head);
    state.approaching = undefined;
  };

  const followRow = (anchor: Anchor): number => {
    if (followerGap(anchor) !== 0 && !isDrawn(anchor.follower, anchor.head)) {
      approach(anchor);
    }

    return followerGap(anchor);
  };

  const align = (before: number): void => {
    const { anchor } = state;

    if (anchor === undefined) {
      return;
    }

    const held = driverGap(anchor);

    if (Math.abs(held) > TOLERANCE) {
      scrollBy(anchor.driver, held);
    }

    const followed = followRow(anchor);
    const distance = Math.abs(held) + Math.abs(followed);

    if (Math.abs(followed) > TOLERANCE) {
      scrollBy(anchor.follower, followed);
    }

    if (distance > TOLERANCE && distance < before) {
      queueMicrotask(() => {
        align(distance);
      });
    }
  };

  const repeat = (): void => {
    align(Number.POSITIVE_INFINITY);
  };

  const keepHead = ({ changes, docChanged, view }: ViewUpdate): void => {
    const { anchor } = state;

    if (docChanged && anchor?.driver === view) {
      state.anchor = {
        ...anchor,
        head: changes.mapPos(anchor.head),
        press: undefined,
      };
    }
  };

  const scrollRoughly = EditorView.scrollHandler.of((view, { head }) => {
    if (state.approaching === undefined || state.anchor?.follower !== view) {
      return false;
    }

    const block = view.lineBlockAt(head);

    scrollBy(
      view,
      view.documentTop + block.top + block.height / 2 - state.approaching,
    );

    return true;
  });

  return {
    start: (anchor) => {
      state.anchor = anchor;
      repeat();
    },
    stop: () => {
      state.anchor = undefined;
    },
    repeat,
    extension: [scrollRoughly, EditorView.updateListener.of(keepHead)],
  };
};
