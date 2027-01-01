import { memo, type ReactNode } from "react";

import { Branch } from "../../ui/branch";
import { BoundRepeatItemCard } from "./bound-repeat-item-card";
import {
  RepeatItemActions,
  type RepeatItemActionsProps,
} from "./repeat-item-actions";

import { useTranslate } from "@/i18n/use-translate";

/** repeat の1つの要素に渡す値。 */
type Props = RepeatItemActionsProps & {
  /** repeat の場所。 */
  path: string;
  /** 要素のフィールドをレンダリングする関数。 */
  children: (path: string, label: string) => ReactNode;
};

const RepeatItemContent = ({
  id,
  path,
  label,
  position,
  isLast,
  onMove,
  onRemove,
  remember,
  children,
}: Props): ReactNode => {
  const t = useTranslate();
  const item = path + "/" + id;
  const itemLabel = t("pageModuleEditor.item", { label, position });

  return (
    <Branch isFirst={position === 1} parent="repeat" target="item">
      <BoundRepeatItemCard
        name={`content.${item}`}
        actions={
          <RepeatItemActions
            id={id}
            label={label}
            position={position}
            isLast={isLast}
            onMove={onMove}
            onRemove={onRemove}
            remember={remember}
          />
        }
        label={itemLabel}
      >
        {children(item, itemLabel)}
      </BoundRepeatItemCard>
    </Branch>
  );
};

/** repeat の1つの要素のヘッダーと、その中のフィールド。 */
export const RepeatItem = memo(RepeatItemContent);
