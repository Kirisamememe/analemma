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

import { definitions } from "./looks/definitions";
import type { Look } from "./looks/look";
import { planLooks } from "./looks/plan-looks";
import { widgetOf } from "./widgets";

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

  if (look.kind === "widget") {
    return Decoration.replace({ widget: widgetOf(look.widget) }).range(
      look.from,
      look.to,
    );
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
      definitions: view.state.field(definitions),
    }).map((look) => rangeOf(look)),
    true,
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
        if (update.view.composing) {
          plugin.decorations = plugin.decorations.map(update.changes);
          plugin.stale = true;

          return;
        }

        if (plugin.stale || hasChanged(update)) {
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
  definitions,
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
