import type { ReactNode } from "react";

import { Cluster } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Text } from "@analemma/ui/typography";

type Props = {
  /** 画像に付けたタグの名前。 */
  name: string;
  /** タグを外すボタンの名前。 */
  removeLabel: string;
  /** 変更を送っている間、外す操作を止めるか。 */
  isDisabled?: boolean;
  /** この画像からタグを外す操作。 */
  onRemove: () => void;
};

/** タグ名の右側に、そのタグを外す操作を置くカプセル。 */
export const AssignedTag = ({
  name,
  removeLabel,
  onRemove,
  isDisabled = false,
}: Props): ReactNode => (
  <Cluster
    as="span"
    className="max-w-full rounded-full bg-surface-muted"
    gap={0}
    inline
    wrap={false}
  >
    <Text as="span" className="separator-e ps-3 pe-2" truncate variant="label">
      {name}
    </Text>
    <Button
      icon="x"
      rounded="end"
      size="sm"
      tone="quiet"
      aria-label={removeLabel}
      isDisabled={isDisabled}
      onPress={onRemove}
    />
  </Cluster>
);
