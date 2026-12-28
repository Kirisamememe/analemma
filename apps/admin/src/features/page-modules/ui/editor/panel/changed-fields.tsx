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
  /** 欄を見せに行く関数。 */
  readonly onShow: () => void;
  /** 前後の違いを開く関数。 */
  readonly onCompare: () => void;
  /** リセットを始める関数。 */
  readonly onReset: () => void;
};

/** 変えたフィールドの一覧に渡す値。 */
type Props = {
  /** 変えたフィールドと、その操作。 */
  fields: readonly Field[];
  /** リセットを止めるか。 */
  isResetDisabled: boolean;
};

/** 変えたフィールドを並べ、押すとその欄を見せ、右の端から違いの表示とリセットができる一覧。 */
export const ChangedFields = ({
  fields,
  isResetDisabled,
}: Props): ReactNode => {
  const t = useTranslate();

  return (
    <div className="hidden @md:block">
      <PanelSection
        note={t("pageModuleEditor.changedCount", { count: fields.length })}
        title={t("pageModuleEditor.changedFields")}
      >
        <SplitBox>
          {fields.map(({ name, label, onShow, onCompare, onReset }) => (
            <SplitRow
              action={
                <>
                  <SplitAction
                    icon="diff"
                    label={t("pageModuleEditor.compareField", { field: label })}
                    onPress={onCompare}
                  />
                  <SplitAction
                    icon="undo-2"
                    isDisabled={isResetDisabled}
                    label={t("pageModuleEditor.resetField", { field: label })}
                    onPress={onReset}
                  />
                </>
              }
              key={name}
            >
              <Pressable
                className="grow px-3 py-2 text-start transition scroll-focus-inset is-hovered:state-hover"
                onPress={onShow}
              >
                <Text as="div" variant="caption">
                  {label}
                </Text>
              </Pressable>
            </SplitRow>
          ))}
        </SplitBox>
      </PanelSection>
    </div>
  );
};
