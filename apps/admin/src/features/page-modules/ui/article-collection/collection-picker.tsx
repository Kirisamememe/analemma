import { type ReactNode, useState } from "react";

import { VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";
import { Popover } from "@analemma/ui/primitives/overlays";
import { Text } from "@analemma/ui/typography";

import type { CollectionChoice } from "@/features/page-modules/editor/logic/article-collection-state";
import { useTranslate } from "@/i18n/use-translate";

type Props = {
  /** 選べる固定タグ。 */
  choices: readonly CollectionChoice[];
  /** 選んであるタグの ID。 */
  value: string | null;
  /** Popover のアクセシブルな名前。 */
  label: string;
  /** Popover を欄の幅に合わせるか、右端のボタンにそろえるか。 */
  surface: "field" | "end";
  /** Popover を開くボタン。 */
  trigger: ReactNode;
  /** 選んだタグの ID を受け取る関数。 */
  onPick: (id: string) => void;
};

/** 公開サイトに渡す記事の一覧を、固定タグの名前と件数から選ぶ Popover。 */
export const CollectionPicker = ({
  choices,
  value,
  label,
  surface,
  trigger,
  onPick,
}: Props): ReactNode => {
  const t = useTranslate();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Popover
      isOpen={isOpen}
      label={label}
      placement={surface === "end" ? "bottom end" : "bottom"}
      trigger={trigger}
      width={surface === "end" ? "sm" : "trigger"}
      onOpenChange={setIsOpen}
    >
      <VStack className="overflow-y-auto overscroll-contain p-1" gap={0}>
        {choices.map(({ id, name, articles }) => (
          <Button
            aria-pressed={id === value}
            className={[
              "h-10 w-full justify-items-stretch rounded-xs px-2",
              id === value ? "bg-fg/10" : "",
            ]}
            key={id}
            shrink
            tone="quiet"
            onPress={() => {
              setIsOpen(false);
              onPick(id);
            }}
          >
            <Icon name="newspaper" />
            <Text
              as="span"
              className="grow text-start"
              truncate
              variant="label"
            >
              {name}
            </Text>
            {articles !== undefined && (
              <Text
                as="span"
                className="shrink-0"
                numeric
                tone="muted"
                variant="caption"
              >
                {t("articles.count", { count: articles.length })}
              </Text>
            )}
          </Button>
        ))}
      </VStack>
    </Popover>
  );
};
