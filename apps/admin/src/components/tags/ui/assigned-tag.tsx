import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";
import { Text } from "@analemma/ui/typography";

type Props = {
  /** 付けたタグの名前。 */
  name: string;
  /** 固定タグにピンを添えるか。 */
  pinned?: boolean;
  /** タグを外すボタンの名前。 */
  removeLabel: string;
  /** 変更を送っている間、外す操作を止めるか。 */
  isDisabled?: boolean;
  /** タグを外す操作。 */
  onRemove: () => void;
};

/** タグ名の右側に、そのタグを外す操作を置くカプセル。 */
export const AssignedTag = ({
  name,
  pinned = false,
  removeLabel,
  onRemove,
  isDisabled = false,
}: Props): ReactNode => (
  <HStack
    as="span"
    className="max-w-full rounded-full bg-surface-muted"
    gap={0}
    inline
    wrap={false}
  >
    {pinned && <Icon className="ms-3 shrink-0" name="pin" size="sm" />}
    <Text
      as="span"
      className={pinned ? "separator-e ps-1 pe-2" : "separator-e ps-3 pe-2"}
      truncate
      variant="label"
    >
      {name}
    </Text>
    <Button
      className="shrink-0 rounded-none rounded-e-full"
      icon="x"
      size="sm"
      tone="quiet"
      aria-label={removeLabel}
      isDisabled={isDisabled}
      onPress={onRemove}
    />
  </HStack>
);
