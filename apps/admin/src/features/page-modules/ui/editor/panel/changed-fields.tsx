import type { ReactNode } from "react";

import { HStack, VStack } from "@analemma/ui/layout";
import { Badge } from "@analemma/ui/primitives/badge";
import { Button, Pressable } from "@analemma/ui/primitives/button";
import { Text } from "@analemma/ui/typography";

import { PanelCard } from "./panel-card";

import { useTranslate } from "@/i18n/use-translate";

type Field = {
  /** フォームの中の場所。 */
  readonly name: string;
  /** 外側のまとまりの名前(フォームの最上位のフィールドでは空)。 */
  readonly group: string;
  /** フィールドの名前。 */
  readonly label: string;
  /** その欄までスクロールする関数。 */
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

const actionClassName = "text-fg-muted is-hovered:text-fg";

/** 変えたフィールドを並べ、押すとその欄を見せ、右のボタンから違いの表示とリセットができるカード。 */
export const ChangedFields = ({
  fields,
  isResetDisabled,
}: Props): ReactNode => {
  const t = useTranslate();

  return (
    <PanelCard
      action={
        <Badge className="me-2 rounded-full px-2" tone="success" variant="soft">
          {t("pageModuleEditor.changedCount", { count: fields.length })}
        </Badge>
      }
      title={t("pageModuleEditor.changedFields")}
    >
      <VStack as="ul" className="divide-y" gap={0}>
        {fields.map(({ name, group, label, onShow, onCompare, onReset }) => {
          const field = group + label;

          return (
            <HStack
              as="li"
              className="px-2 py-1"
              gap={0.5}
              key={name}
              wrap={false}
            >
              <Pressable
                className="grow rounded-control p-2 text-start transition is-hovered:state-hover"
                onPress={onShow}
              >
                <Text as="div" variant="caption">
                  <span className="text-fg-muted">{group}</span>
                  {label}
                </Text>
              </Pressable>
              <Button
                aria-label={t("pageModuleEditor.compareField", { field })}
                className={actionClassName}
                icon="diff"
                onPress={onCompare}
                size="sm"
                tone="quiet"
              />
              <Button
                aria-label={t("pageModuleEditor.resetField", { field })}
                className={actionClassName}
                icon="undo-2"
                isDisabled={isResetDisabled}
                onPress={onReset}
                size="sm"
                tone="quiet"
              />
            </HStack>
          );
        })}
      </VStack>
    </PanelCard>
  );
};
