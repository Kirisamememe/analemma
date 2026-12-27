import type { FieldDefinition } from "@analemma/contract";

import {
  type ChangedField,
  collectContentChanges,
  type ValuePair,
} from "./changes";

import { findMoved } from "@/components/text-diff/logic/find-moved";

/** 要素の並びの変更。 */
export type RepeatItemChange = {
  /** 足したか、消したか、動かしたか。 */
  readonly _tag: "Added" | "Removed" | "Moved";
  /** 要素の ID。 */
  readonly id: string;
  /** 1から数えた位置(足した要素は今の、ほかは保存したときの位置)。 */
  readonly position: number;
  /** 動かした先の位置(動かした要素以外では、今と同じ位置)。 */
  readonly to: number;
  /** 要素を見分けるための、最初に入力した文字列。 */
  readonly summary: string;
};

/** 要素の並びを変えた repeat の、変更の内訳。 */
type RepeatChanges = {
  /** 要素ごとの並びの変更。 */
  readonly items: readonly RepeatItemChange[];
  /** 残した要素の中で変えたフィールド。 */
  readonly fields: readonly ChangedField[];
};

type Repeat = {
  /** repeat の定義。 */
  readonly definition: Extract<
    FieldDefinition,
    Record<"fields", readonly FieldDefinition[]>
  >;
  /** repeat の場所。 */
  readonly path: string;
  /** repeat の外側までの段。 */
  readonly steps: ChangedField["steps"];
};

const TEXT_TYPES = new Set<FieldDefinition["type"]>([
  "text",
  "longText",
  "url",
]);

/** 要素の並びの変更と、残した要素の中の変更を調べる。 */
export const collectRepeatChanges = (
  { definition, path, steps }: Repeat,
  pair: ValuePair,
): RepeatChanges => {
  const before = pair.saved.items[path] ?? [];
  const after = pair.current.items[path] ?? [];

  const summaryOf = (side: keyof ValuePair, id: string): string => {
    const texts = definition.fields
      .filter(({ type }) => TEXT_TYPES.has(type))
      .map(({ key }) => pair[side].content[`${path}/${id}/${key}`]);

    const first = texts.find((text) => typeof text === "string" && text !== "");

    return String(first ?? "").split("\n", 1)[0] ?? "";
  };

  const kept = after.filter((id) => before.includes(id));

  const moved = findMoved({
    before: before.filter((id) => after.includes(id)),
    after: kept,
  });

  return {
    items: [
      ...before
        .filter((id) => !after.includes(id))
        .map((id) => ({
          _tag: "Removed" as const,
          id,
          position: before.indexOf(id) + 1,
          to: before.indexOf(id) + 1,
          summary: summaryOf("saved", id),
        })),
      ...moved.map((id) => ({
        _tag: "Moved" as const,
        id,
        position: before.indexOf(id) + 1,
        to: after.indexOf(id) + 1,
        summary: summaryOf("current", id),
      })),
      ...after
        .filter((id) => !before.includes(id))
        .map((id) => ({
          _tag: "Added" as const,
          id,
          position: after.indexOf(id) + 1,
          to: after.indexOf(id) + 1,
          summary: summaryOf("current", id),
        })),
    ],
    fields: kept.flatMap((id) =>
      collectContentChanges(
        {
          fields: definition.fields,
          parent: `${path}/${id}/`,
          steps: [
            ...steps,
            { label: definition.label, position: after.indexOf(id) + 1 },
          ],
        },
        pair,
      ),
    ),
  };
};
