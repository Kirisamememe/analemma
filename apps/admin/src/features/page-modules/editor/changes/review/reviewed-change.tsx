import type { ReactNode } from "react";

import { ReviewSection } from "../../../ui/editor/review/review-section";
import type { EditorValues, FlatFieldValue } from "../../logic/flat-content";
import type { ChangedField, ValuePair } from "../logic/changes";
import { describeChange } from "../logic/describe-change";
import { isPageField } from "../logic/reset-field";
import { FieldDiff } from "./field-diff";

import { useTranslate } from "@/i18n/use-translate";

const CONTENT = "content.";

/** 確認に出す1つの変更に渡す値。 */
type Props = {
  /** 変えたフィールド。 */
  change: ChangedField;
  /** 保存した値と今の値。 */
  pair: ValuePair;
};

const valueOf = (values: EditorValues, name: string): FlatFieldValue =>
  isPageField(name)
    ? values[name]
    : (values.content[name.slice(CONTENT.length)] ?? null);

/** 変えたフィールドの名前と、前後の違い。 */
export const ReviewedChange = ({ change, pair }: Props): ReactNode => {
  const t = useTranslate();
  const { name, definition } = change;

  return (
    <ReviewSection title={describeChange(change, t)}>
      <FieldDiff
        after={valueOf(pair.current, name)}
        before={valueOf(pair.saved, name)}
        definition={definition}
      />
    </ReviewSection>
  );
};
