import { syntaxTree } from "@codemirror/language";
import {
  type EditorState,
  type Extension,
  type Range,
  StateEffect,
  StateField,
} from "@codemirror/state";
import {
  Decoration,
  type DecorationSet,
  EditorView,
  ViewPlugin,
  type ViewUpdate,
} from "@codemirror/view";

import type { Look } from "./look";
import { planLooks } from "./plan-looks";

const setFocused = StateEffect.define<boolean>();
const refresh = StateEffect.define();

const focused = StateField.define<boolean>({
  create: () => false,
  update: (value, transaction) =>
    transaction.effects.reduce(
      (current, effect) => (effect.is(setFocused) ? effect.value : current),
      value || transaction.isUserEvent("select.pointer"),
    ),
});

const hide = Decoration.replace({});

const rangeOf = (look: Look): Range<Decoration> => {
  if (look.kind === "hide") {
    return hide.range(look.from, look.to);
  }

  return look.kind === "line"
    ? Decoration.line({ class: look.name }).range(look.from)
    : Decoration.mark({ class: look.name }).range(look.from, look.to);
};

const build = (view: EditorView): DecorationSet =>
  Decoration.set(
    planLooks({
      state: view.state,
      ranges: view.visibleRanges,
      focused: view.state.field(focused),
    }).map((look) => rangeOf(look)),
    true,
  );

const isRefreshed = (update: ViewUpdate): boolean =>
  update.transactions.some((transaction) =>
    transaction.effects.some((effect) => effect.is(refresh)),
  );

const hasChanged = (update: ViewUpdate): boolean => {
  const before: EditorState = update.startState;

  return (
    update.docChanged ||
    update.viewportChanged ||
    update.selectionSet ||
    before.field(focused) !== update.state.field(focused) ||
    syntaxTree(before) !== syntaxTree(update.state)
  );
};

const looks = ViewPlugin.define(
  (view) => {
    const plugin = {
      decorations: build(view),
      stale: false,
      update: (update: ViewUpdate): void => {
        if (update.view.composing && !isRefreshed(update)) {
          plugin.decorations = plugin.decorations.map(update.changes);
          plugin.stale = true;

          return;
        }

        if (plugin.stale || isRefreshed(update) || hasChanged(update)) {
          plugin.decorations = build(update.view);
          plugin.stale = false;
        }
      },
    };

    return plugin;
  },
  { decorations: (plugin) => plugin.decorations },
);

/** WYSIWYG エディタの、本文に見た目を重ねる拡張。 */
export const wysiwygLooks = (): Extension => [
  focused,
  looks,
  EditorView.focusChangeEffect.of((_state, focusing) =>
    setFocused.of(focusing),
  ),
  EditorView.domEventHandlers({
    compositionend: (_event, view) => {
      setTimeout(() => {
        view.dispatch({ effects: refresh.of(null) });
      }, 0);

      return false;
    },
  }),
];
