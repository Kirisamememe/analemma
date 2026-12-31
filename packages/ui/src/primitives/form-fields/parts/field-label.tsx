import type { ReactNode } from "react";

import { Label } from "@analemma/ui/primitives/form-fields/label";

import { ChangedBadge } from "./changed-badge";
import { NecessityBadge } from "./necessity-badge";

/** 入力欄のラベルに渡す値。 */
type Props = {
  /** ラベルの文言。 */
  children: string;
  /** 必須であることを示す文言。 */
  requiredLabel?: string | undefined;
  /** 入力が任意であることを示す文言。 */
  optionalLabel?: string | undefined;
  /** 値を変えたことを示す文言。 */
  changedLabel?: string | undefined;
};

/** 入力欄のラベル。 */
export const FieldLabel = ({
  children,
  requiredLabel,
  optionalLabel,
  changedLabel,
}: Props): ReactNode => {
  const shownOptionalLabel =
    requiredLabel === undefined ? optionalLabel : undefined;

  return (
    <Label className="flex items-start gap-2 text-fg">
      {children}
      {requiredLabel !== undefined && (
        <NecessityBadge necessity="required">{requiredLabel}</NecessityBadge>
      )}
      {shownOptionalLabel !== undefined && (
        <NecessityBadge necessity="optional">
          {shownOptionalLabel}
        </NecessityBadge>
      )}
      {changedLabel !== undefined && (
        <ChangedBadge>{changedLabel}</ChangedBadge>
      )}
    </Label>
  );
};
