import { type EditorState, StateEffect, StateField } from "@codemirror/state";

import type { Span } from "../wysiwyg/looks/planning";

/** もう片方のエディタで選択している行の範囲を、状態に書く effect。 */
export const setLinkedLines = StateEffect.define<Span | undefined>();

/** 選択が触れている行の、初めの行の初めから、終わりの行の終わりまでの範囲を返す。 */
export const selectedLines = ({ doc, selection }: EditorState): Span => {
  const { empty, from, to } = selection.main;
  const last = doc.lineAt(to);

  return {
    from: doc.lineAt(from).from,
    to: !empty && to === last.from ? last.from - 1 : last.to,
  };
};

/** もう片方のエディタで選択している行の範囲を持つ、状態の field。 */
export const linkedLines = StateField.define<Span | undefined>({
  create: () => undefined,
  update: (value, { changes, effects }) =>
    effects.reduce<Span | undefined>(
      (current, effect) => (effect.is(setLinkedLines) ? effect.value : current),
      value === undefined || changes.empty
        ? value
        : {
            from: changes.mapPos(value.from, -1),
            to: changes.mapPos(value.to, 1),
          },
    ),
});

/** 2つの範囲が同じかを返す。 */
export const isSameSpan = (
  left: Span | undefined,
  right: Span | undefined,
): boolean => left?.from === right?.from && left?.to === right?.to;
