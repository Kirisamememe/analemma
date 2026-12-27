import type { ReactNode } from "react";

import type { FieldDefinition } from "@analemma/contract";
import { HStack } from "@analemma/ui/layout";
import { Pressable } from "@analemma/ui/primitives/button";
import { Text } from "@analemma/ui/typography";

import { KindFieldTree } from "./kind-field-tree";

import { useTranslate } from "@/i18n/use-translate";

type Props = {
  /** 種類のラベル。 */
  label: string;
  /** 種類のフィールドの定義。 */
  fields: readonly FieldDefinition[];
  /** この種類で作ったページモジュールの件数(無いか、まだ分からなければ undefined)。 */
  createdCount: number | undefined;
  /** この種類を選んだときに呼ぶ関数。 */
  onSelect: () => void;
};

/** 種類のフィールドをすべて見せ、押すとその種類を選ぶカード。 */
export const KindCard = ({
  label,
  fields,
  createdCount,
  onSelect,
}: Props): ReactNode => {
  const t = useTranslate();

  return (
    <Pressable
      aria-label={label}
      className={[
        "relative block w-full px-4 pt-4 pb-2 text-start",
        "rounded-control border bg-surface shadow-control",
        "transition is-pressed:state-pressed",
        "after:pointer-events-none after:absolute after:-inset-px after:rounded-control is-hovered:after:state-hover",
      ]}
      onPress={onSelect}
    >
      <HStack
        align="baseline"
        as="span"
        className="border-b pb-3"
        gap={2}
        justify="between"
        wrap={false}
      >
        <Text as="span" variant="section">
          {label}
        </Text>
        {createdCount !== undefined && (
          <Text as="span" className="shrink-0" tone="muted" variant="caption">
            {t("pageModuleEditor.createdCount", { count: createdCount })}
          </Text>
        )}
      </HStack>
      <span className="block pt-1.5">
        <KindFieldTree fields={fields} />
      </span>
    </Pressable>
  );
};
