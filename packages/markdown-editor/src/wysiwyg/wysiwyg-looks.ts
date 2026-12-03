import { syntaxTree } from "@codemirror/language";
import {
  type EditorState,
  type Extension,
  type Range,
  StateEffect,
} from "@codemirror/state";
import {
  Decoration,
  type DecorationSet,
  EditorView,
  ViewPlugin,
  type ViewUpdate,
} from "@codemirror/view";

import { directiveDrawings } from "./figures/directive-drawings";
import { focused, setFocused } from "./focus";
import { definitions } from "./looks/definitions";
import { listPrefix } from "./looks/list-number";
import type { Look } from "./looks/look";
import { lookRanges } from "./looks/look-ranges";
import { planLooks } from "./looks/plan-looks";
import { widgetOf } from "./widgets";

const refresh = StateEffect.define();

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
    ? Decoration.line({
        class: look.name,
        ...(look.style === undefined
          ? {}
          : { attributes: { style: look.style } }),
      }).range(look.from)
    : Decoration.mark({ class: look.name }).range(look.from, look.to);
};

const build = (view: EditorView): DecorationSet =>
  Decoration.set(
    planLooks({
      state: view.state,
      ranges: lookRanges({
        viewport: view.viewport,
        visible: view.visibleRanges,
        cursors: [
          view.state.selection.main.anchor,
          view.state.selection.main.head,
        ],
        length: view.state.doc.length,
        lineAt: (position) => view.lineBlockAt(position),
      }),
      focused: view.state.field(focused),
      definitions: view.state.field(definitions),
      drawings: view.state.field(directiveDrawings),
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
    before.field(directiveDrawings) !== update.state.field(directiveDrawings) ||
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
  listPrefix,
  directiveDrawings,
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
