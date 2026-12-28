import type { ReactNode } from "react";

import type { RepeatItemChange } from "../logic/repeat-changes";

import { DiffBox } from "@/components/diff/ui/diff-box";
import { DiffRow } from "@/components/diff/ui/diff-row";
import { useTranslate } from "@/i18n/use-translate";

const KINDS = { Added: "added", Removed: "removed", Moved: "none" } as const;

const MESSAGES = {
  Added: "pageModuleEditor.review.itemAdded",
  Removed: "pageModuleEditor.review.itemRemoved",
  Moved: "pageModuleEditor.review.itemMoved",
} as const;

/** repeat の並びの違いに渡す値。 */
type Props = {
  /** repeat のラベル。 */
  label: string;
  /** 要素ごとの並びの変更。 */
  items: readonly RepeatItemChange[];
};

/** 足した・消した・動かした要素を、1行ずつ見せる。 */
export const RepeatDiff = ({ label, items }: Props): ReactNode => {
  const t = useTranslate();

  const describe = ({
    _tag,
    position,
    to,
    summary,
  }: RepeatItemChange): string => {
    const item = t("pageModuleEditor.item", { label, position });

    const isInPlace = _tag === "Moved" && position === to; // ほかを消した分で、番号だけが元と同じになる

    return t(
      isInPlace ? "pageModuleEditor.review.itemReordered" : MESSAGES[_tag],
      {
        item:
          summary === ""
            ? item
            : t("pageModuleEditor.review.namedItem", { item, summary }),
        to,
      },
    );
  };

  return (
    <DiffBox>
      {items.map((item) => (
        <DiffRow key={item.id} kind={KINDS[item._tag]}>
          {describe(item)}
        </DiffRow>
      ))}
    </DiffBox>
  );
};
