import { EditorState } from "@codemirror/state";

import { markdownLanguage } from "../editor/markdown-language";
import type { DirectiveDrawing } from "../wysiwyg/figures/directive-drawings";
import { collectDefinitions } from "../wysiwyg/looks/definitions";
import type { Look } from "../wysiwyg/looks/look";
import { planLooks } from "../wysiwyg/looks/plan-looks";

/** 見た目を作る本文と、カーソルの置き方。 */
export type Scene = {
  /** 本文。 */
  readonly doc: string;
  /** カーソルの位置。 */
  readonly cursor?: number;
  /** 範囲を選ぶときの、選択の終わりの位置。 */
  readonly head?: number;
  /** 見た目を作る範囲の終わり。 */
  readonly until?: number;
  /** directive の描き方の一覧。 */
  readonly drawings?: readonly DirectiveDrawing[];
};

const describeLook = (look: Look, doc: string): string => {
  if (look.kind === "line") {
    return `line ${look.name} @${String(look.from)}${look.style === undefined ? "" : ` {${look.style}}`}`;
  }

  const text = doc.slice(look.from, look.to);

  if (look.kind === "widget") {
    const state =
      look.widget.type === "task"
        ? `:${String(look.widget.checked)}`
        : look.widget.type === "number"
          ? `:${String(look.widget.number)}`
          : "";

    return `widget ${look.widget.type}${state} ${text}`;
  }

  return look.kind === "hide" ? `hide ${text}` : `${look.name} ${text}`;
};

/** 本文と選択から、見た目の一覧を作る。 */
export const plannedFor = ({
  cursor,
  doc,
  drawings = [],
  head,
  until,
}: Scene): Look[] => {
  const state = EditorState.create({
    doc,
    extensions: [markdownLanguage.extension],
    ...(cursor === undefined
      ? {}
      : { selection: { anchor: cursor, head: head ?? cursor } }),
  });

  return planLooks({
    state,
    ranges: [{ from: 0, to: until ?? doc.length }],
    focused: cursor !== undefined,
    definitions: collectDefinitions(state),
    drawings,
  });
};

/** 本文と選択から作った見た目の一覧を、テストで比べる文字の並びにする。 */
export const looksOf = (scene: Scene): string[] =>
  plannedFor(scene).map((look) => describeLook(look, scene.doc));
