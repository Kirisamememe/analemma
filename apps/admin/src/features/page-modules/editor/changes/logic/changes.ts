import type { FieldDefinition } from "@analemma/contract";

import type { EditorValues } from "../../logic/flat-content";

/** 変えたフィールドまでの、まとまりの1段。 */
export type ChangeStep = {
  /** まとまりかフィールドのラベル。 */
  readonly label: string;
  /** repeat の要素の、1から数えた位置。 */
  readonly position?: number;
};

/** 保存した値から変えたフィールド。 */
export type ChangedField = {
  /** フォームの中の場所。 */
  readonly name: string;
  /** 外側から並べた、フィールドまでの段(slug とタイトルでは空)。 */
  readonly steps: readonly ChangeStep[];
  /** 種類の定義のフィールド(slug とタイトルでは無し)。 */
  readonly definition?: FieldDefinition;
};

/** 比べる2つの値。 */
export type ValuePair = {
  /** 保存した値。 */
  readonly saved: EditorValues;
  /** 今の値。 */
  readonly current: EditorValues;
};

const isSameOrder = (
  left: readonly string[],
  right: readonly string[],
): boolean =>
  left.length === right.length &&
  left.every((id, index) => id === right[index]);

/** 調べ始める段。 */
type Origin = {
  /** この段の定義。 */
  readonly fields: readonly FieldDefinition[];
  /** 親の場所。 */
  readonly parent: string;
  /** この段までのまとまり。 */
  readonly steps: readonly ChangeStep[];
};

/** ある段から内側で変えたフィールドを、定義の順に集める。 */
export const collectContentChanges = (
  { fields, parent, steps }: Origin,
  pair: ValuePair,
): readonly ChangedField[] =>
  fields.flatMap((definition): readonly ChangedField[] => {
    const { label } = definition;
    const path = parent + definition.key;

    const changed = {
      name: `content.${path}`,
      steps: [...steps, { label }],
      definition,
    };

    if (definition.type === "group") {
      return collectContentChanges(
        {
          fields: definition.fields,
          parent: path + "/",
          steps: changed.steps,
        },
        pair,
      );
    }

    if (definition.type === "repeat") {
      const ids = pair.current.items[path] ?? [];

      if (!isSameOrder(pair.saved.items[path] ?? [], ids)) return [changed];

      return ids.flatMap((id, index) =>
        collectContentChanges(
          {
            fields: definition.fields,
            parent: `${path}/${id}/`,
            steps: [...steps, { label, position: index + 1 }],
          },
          pair,
        ),
      );
    }

    return pair.saved.content[path] === pair.current.content[path]
      ? []
      : [changed];
  });

/** 変えたフィールドを、画面に並ぶ順に集める。 */
export const collectChanges = (
  fields: readonly FieldDefinition[],
  pair: ValuePair,
): readonly ChangedField[] => [
  ...(["slug", "title"] as const)
    .filter((name) => pair.saved[name] !== pair.current[name])
    .map((name) => ({ name, steps: [] })),
  ...collectContentChanges({ fields, parent: "", steps: [] }, pair),
];
