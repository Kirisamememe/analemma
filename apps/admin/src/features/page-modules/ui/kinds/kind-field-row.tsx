import type { ReactNode } from "react";

import type { FieldDefinition } from "@analemma/contract";
import { Center, HStack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { Badge } from "@analemma/ui/primitives/badge";
import { Icon } from "@analemma/ui/primitives/graphics";
import { Text } from "@analemma/ui/typography";

import { FIELD_TYPE_ICONS } from "./logic/field-type-icon";

import { useTranslate } from "@/i18n/use-translate";

type Props = {
  /** フィールドの定義。 */
  field: FieldDefinition;
};

/** 種類のカードの1行に出す、フィールドの型のアイコン・ラベル・型の名前。 */
export const KindFieldRow = ({ field }: Props): ReactNode => {
  const t = useTranslate();
  const isNest = "fields" in field;
  const isOptional = !isNest && field.optional === true;

  return (
    <HStack align="start" as="span" className="py-2" gap={1.5} wrap={false}>
      <Center
        as="span"
        className={merge(
          "-my-0.5 size-6 shrink-0 text-fg-muted",
          isNest && "rounded-full border-2",
        )}
      >
        <Icon
          name={FIELD_TYPE_ICONS[field.type]}
          size={isNest ? "sm" : "md"}
          weight={isNest ? "bold" : "regular"}
        />
      </Center>
      <HStack as="span" gapX={1.5}>
        <Text as="span" variant={isNest ? "label" : "body"}>
          {field.label}
        </Text>
        {isOptional && (
          <Badge tone="neutral" variant="soft">
            {t("ui.optional")}
          </Badge>
        )}
      </HStack>
      <Text
        as="span"
        className="ms-auto shrink-0"
        tone="muted"
        variant="caption"
      >
        {t(`pageModuleEditor.fieldType.${field.type}`)}
      </Text>
    </HStack>
  );
};
