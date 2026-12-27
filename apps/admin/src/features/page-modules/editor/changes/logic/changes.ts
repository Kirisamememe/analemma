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

/** 変えたフィールドを、画面に並ぶ順に集める。 */
export const collectChanges = (
  fields: readonly FieldDefinition[],
  { saved, current }: ValuePair,
): readonly ChangedField[] => {
  const changes: ChangedField[] = (["slug", "title"] as const)
    .filter((name) => saved[name] !== current[name])
    .map((name) => ({ name, steps: [] }));

  const visit = (
    definitions: readonly FieldDefinition[],
    { parent, steps }: Record<"parent", string> & Pick<ChangedField, "steps">,
  ): void => {
    for (const definition of definitions) {
      const { label } = definition;
      const path = parent + definition.key;

      const changed = {
        name: `content.${path}`,
        steps: [...steps, { label }],
        definition,
      };

      if (definition.type === "group") {
        visit(definition.fields, { parent: path + "/", steps: changed.steps });
      } else if (definition.type === "repeat") {
        const ids = current.items[path] ?? [];

        if (!isSameOrder(saved.items[path] ?? [], ids)) {
          changes.push(changed);
          continue;
        }

        for (const [index, id] of ids.entries()) {
          visit(definition.fields, {
            parent: `${path}/${id}/`,
            steps: [...steps, { label, position: index + 1 }],
          });
        }
      } else if (saved.content[path] !== current.content[path]) {
        changes.push(changed);
      }
    }
  };

  visit(fields, { parent: "", steps: [] });

  return changes;
};
