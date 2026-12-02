import type { Extension } from "@codemirror/state";
import { EditorView, type ViewUpdate } from "@codemirror/view";

import type { Span } from "../wysiwyg/looks/planning";
import {
  isSameSpan,
  linkedLines,
  selectedLines,
  setLinkedLines,
} from "./linked-lines";
import { isShown } from "./rows";
import { sourceHighlight } from "./source-highlight";
import { wysiwygBar } from "./wysiwyg-bar";

/** 2つのエディタ。 */
export type Views = {
  /** ソースエディタ。 */
  readonly source: EditorView;
  /** WYSIWYG エディタ。 */
  readonly wysiwyg: EditorView;
};

/** 2つのエディタのそれぞれに入れる拡張。 */
export type CursorLink = {
  /** ソースエディタに入れる拡張。 */
  readonly source: Extension;
  /** WYSIWYG エディタに入れる拡張。 */
  readonly wysiwyg: Extension;
  /** 最後に操作したエディタを返す。 */
  readonly active: () => EditorView;
  /** 操作したエディタを知らせる。 */
  readonly drive: (view: EditorView) => void;
};

/** 追うために覚えておくもの。 */
type LinkState = {
  /** 最後に操作したエディタ。 */
  driver: EditorView | undefined;
  /** 追う処理を予約したか。 */
  isQueued: boolean;
};

const isActive = ({ contentDOM, root }: EditorView): boolean =>
  root.activeElement === contentDOM;

const showLines = (view: EditorView, lines: Span | undefined): void => {
  if (!isSameSpan(view.state.field(linkedLines), lines)) {
    view.dispatch({ effects: setLinkedLines.of(lines) });
  }
};

/** 2つのエディタで、カーソルのある行を互いに示す拡張を作る。 */
export const cursorLink = (views: () => Views): CursorLink => {
  const state: LinkState = { driver: undefined, isQueued: false };

  const run = (): void => {
    const { driver } = state;
    const { source, wysiwyg } = views();

    state.isQueued = false;

    if (driver === undefined) {
      return;
    }

    showLines(driver, undefined);
    showLines(
      driver === source ? wysiwyg : source,
      selectedLines(driver.state),
    );
  };

  const drive = (driver: EditorView): void => {
    state.driver = driver;

    if (!state.isQueued) {
      state.isQueued = true;
      queueMicrotask(run);
    }
  };

  const follow = (update: ViewUpdate): void => {
    const { view } = update;

    const isOperated =
      update.selectionSet ||
      update.docChanged ||
      (update.focusChanged && state.driver !== view);

    if (isOperated && isActive(view)) {
      drive(view);
    }
  };

  const shared = EditorView.updateListener.of(follow);

  const active = (): EditorView =>
    state.driver !== undefined && isShown(state.driver)
      ? state.driver
      : views().wysiwyg;

  return {
    active,
    drive,
    source: [shared, sourceHighlight],
    wysiwyg: [shared, wysiwygBar],
  };
};
