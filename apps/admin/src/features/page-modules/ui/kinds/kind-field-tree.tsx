import type { ReactNode } from "react";

import type { FieldDefinition } from "@analemma/contract";

import { KindFieldRow } from "./kind-field-row";
import { TreeLine } from "./tree-line";

type Props = {
  /** 同じ段に並べるフィールドの定義。 */
  fields: readonly FieldDefinition[];
  /** group か repeat の中の段か。 */
  isNested?: boolean;
};

/** 種類のフィールドを定義の順に並べ、group と repeat の中を枝でつなぐ。 */
export const KindFieldTree = ({ fields, isNested = false }: Props): ReactNode =>
  fields.map((field, index) => {
    const nested = "fields" in field ? field.fields : undefined;
    const elbow = nested === undefined ? "elbowToField" : "elbowToGroup";
    const continues = isNested && index < fields.length - 1;

    return (
      <span key={field.key} className="relative block">
        {continues && <TreeLine shape="through" />}
        {isNested && <TreeLine shape={elbow} />}
        <span className="relative block">
          <KindFieldRow field={field} />
          {nested !== undefined && <TreeLine shape="stem" />}
        </span>
        {nested !== undefined && (
          <span className="block ps-8">
            <KindFieldTree fields={nested} isNested />
          </span>
        )}
      </span>
    );
  });
