import type { ReactNode } from "react";

import { TextDiff } from "@analemma/ui/patterns/diff";

import { ImageDiff } from "../../../ui/editor/review/image-diff";
import { ValueDiff } from "../../../ui/editor/review/value-diff";
import type { FlatFieldValue } from "../../logic/flat-content";
import type { ChangedField } from "../logic/changes";
import { CollectionDiff } from "./collection-diff";
import { ImageValue } from "./image-value";

import { useTranslate } from "@/i18n/use-translate";

/** 1つのフィールドの違いを見せる部品に渡す値。 */
type Props = {
  /** 種類の定義のフィールド(slug とタイトルでは無し)。 */
  definition: ChangedField["definition"] | undefined;
  /** 前の値。 */
  before: FlatFieldValue;
  /** 後の値。 */
  after: FlatFieldValue;
};

const toId = (value: FlatFieldValue): string | null =>
  typeof value === "string" ? value : null;

/** 前後の値の違いを、フィールドの型に合う形で見せる。 */
export const FieldDiff = ({ definition, before, after }: Props): ReactNode => {
  const t = useTranslate();

  const labelOf = (value: FlatFieldValue): string => {
    const text = value === null ? "" : String(value);

    if (definition?.type === "date") return text.replaceAll("-", "/");

    if (definition?.type !== "select") return text;

    return (
      definition.options.find((option) => option.value === value)?.label ?? text
    );
  };

  const onOff = (value: FlatFieldValue): string =>
    t(
      value === true
        ? "pageModuleEditor.review.on"
        : "pageModuleEditor.review.off",
    );

  if (definition?.type === "boolean") {
    return <ValueDiff after={onOff(after)} before={onOff(before)} />;
  }

  if (definition?.type === "image") {
    return (
      <ImageDiff
        after={<ImageValue id={toId(after)} />}
        before={<ImageValue id={toId(before)} />}
      />
    );
  }

  if (definition?.type === "articleCollection") {
    return <CollectionDiff after={toId(after)} before={toId(before)} />;
  }

  return (
    <TextDiff
      after={labelOf(after)}
      before={labelOf(before)}
      emptyLabel={t("pageModuleEditor.review.empty")}
    />
  );
};
