import type { ReactNode } from "react";

import { Button } from "@analemma/ui/primitives/button";
import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

const capsule = tv({
  slots: {
    root: "inline-flex max-w-full min-w-0 items-center rounded-full bg-surface-muted",
    name: [
      "min-w-0 truncate separator-e ps-3 pe-2",
      typography({ role: "label" }),
    ],
  },
});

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
}: Props): ReactNode => {
  const style = capsule();
  return (
    <span className={style.root()}>
      <span className={style.name()}>{name}</span>
      <Button
        icon="x"
        rounded="end"
        size="sm"
        tone="quiet"
        aria-label={removeLabel}
        isDisabled={isDisabled}
        onPress={onRemove}
      />
    </span>
  );
};
