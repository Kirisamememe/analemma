import type { Extension } from "@codemirror/state";
import { EditorView, ViewPlugin, type ViewUpdate } from "@codemirror/view";

import { isRelayed } from "../editor/text-relay";
import type { Span } from "../wysiwyg/looks/planning";
import { drawnRowPosition } from "../wysiwyg/tables/drawn-row";
import { createAlignment, type Press } from "./alignment";
import {
  isSameSpan,
  linkedLines,
  selectedLines,
  setLinkedLines,
} from "./linked-lines";
import { isShown, rowCenter } from "./rows";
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
  /** 押した場所。 */
  press: Press | undefined;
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

const pressAt = (view: EditorView, event: MouseEvent): Press => {
  const position =
    drawnRowPosition(view, event.target) ??
    view.posAtCoords({ x: event.clientX, y: event.clientY }, false);

  return { position, center: rowCenter(view, { position }) };
};

/** 受け取るイベント。 */
type Listened<Type extends keyof HTMLElementEventMap> = {
  /** イベントの名前。 */
  readonly type: Type;
  /** capture で受け取るか。 */
  readonly capture: boolean;
};

const onDom = <Type extends keyof HTMLElementEventMap>(
  { capture, type }: Listened<Type>,
  handle: (event: HTMLElementEventMap[Type], view: EditorView) => void,
): Extension =>
  ViewPlugin.define((view) => {
    const listener = (event: HTMLElementEventMap[Type]): void => {
      handle(event, view);
    };

    view.dom.addEventListener(type, listener, { capture, passive: true });

    return {
      destroy: () => {
        view.dom.removeEventListener(type, listener, { capture });
      },
    };
  });

/** 2つのエディタで、カーソルのある行を互いに示し、同じ高さにそろえる拡張を作る。 */
export const cursorLink = (views: () => Views): CursorLink => {
  const alignment = createAlignment();

  const state: LinkState = {
    driver: undefined,
    press: undefined,
    isQueued: false,
  };

  const run = (): void => {
    const { press, driver } = state;
    const { source, wysiwyg } = views();

    state.isQueued = false;
    state.press = undefined;

    if (driver === undefined) {
      return;
    }

    const follower = driver === source ? wysiwyg : source;

    const { assoc, head } = driver.state.selection.main;

    showLines(driver, undefined);
    showLines(follower, selectedLines(driver.state));

    alignment.start({
      driver,
      follower,
      head,
      side: assoc < 0 ? -1 : 1,
      press,
    });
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
      update.transactions.some(
        (transaction) =>
          !isRelayed(transaction) &&
          (transaction.docChanged || transaction.selection !== undefined),
      ) ||
      (update.focusChanged && state.driver !== view);

    if (isOperated && isActive(view)) {
      drive(view);
    } else if (update.geometryChanged || update.heightChanged) {
      queueMicrotask(alignment.repeat);
    }
  };

  const shared: Extension = [
    alignment.extension,
    EditorView.updateListener.of(follow),
    (["pointerdown", "touchmove", "wheel"] as const).map((type) =>
      onDom({ type, capture: true }, alignment.stop),
    ),
    onDom({ type: "mousedown", capture: true }, (event, view) => {
      const { button, target } = event;

      if (
        button === 0 &&
        target instanceof Node &&
        view.contentDOM.contains(target)
      ) {
        state.press = pressAt(view, event);
      }
    }),
    onDom({ type: "mousedown", capture: false }, (event, view) => {
      if (event.defaultPrevented && !isActive(view)) {
        state.press = undefined;
      } else if (state.press !== undefined) {
        drive(view);
      }
    }),
  ];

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
