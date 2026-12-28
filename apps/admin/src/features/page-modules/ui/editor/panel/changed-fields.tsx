import type { ReactNode } from "react";

import { Pressable } from "@analemma/ui/primitives/button";
import { Text } from "@analemma/ui/typography";

import { PanelSection } from "./panel-section";
import { SplitAction } from "./split/split-action";
import { SplitBox } from "./split/split-box";
import { SplitRow } from "./split/split-row";

import { useTranslate } from "@/i18n/use-translate";

type Field = {
  /** フォームの中の場所。 */
  readonly name: string;
  /** 外側のまとまりから並べた名前。 */
  readonly label: string;
};

/** 変えたフィールドの一覧に渡す値。 */
type Props = {
  /** 変えたフィールド。 */
  fields: readonly Field[];
  /** リセットを止めるか。 */
  isResetDisabled: boolean;
  /** フィールドを見せに行く関数。 */
  onShow: (name: string) => void;
  /** フィールドのリセットを始める関数。 */
  onReset: (field: Field) => void;
};

/** 変えたフィールドを並べ、押すとその欄を見せ、右の端からリセットできる一覧。 */
export const ChangedFields = ({
  fields,
  isResetDisabled,
  onShow,
  onReset,
}: Props): ReactNode => {
  const t = useTranslate();

  return (
    <div className="hidden @md:block">
      <PanelSection
        note={t("pageModuleEditor.changedCount", { count: fields.length })}
        title={t("pageModuleEditor.changedFields")}
      >
        <SplitBox>
          {fields.map((field) => (
            <SplitRow
              action={
                <SplitAction
                  icon="undo-2"
                  isDisabled={isResetDisabled}
                  label={t("pageModuleEditor.resetField", {
                    field: field.label,
                  })}
                  onPress={() => {
                    onReset(field);
                  }}
                />
              }
              key={field.name}
            >
              <Pressable
                className="grow px-3 py-2 text-start transition scroll-focus-inset is-hovered:state-hover"
                onPress={() => {
                  onShow(field.name);
                }}
              >
                <Text as="div" variant="caption">
                  {field.label}
                </Text>
              </Pressable>
            </SplitRow>
          ))}
        </SplitBox>
      </PanelSection>
    </div>
  );
};
