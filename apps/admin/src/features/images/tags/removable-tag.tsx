import type { ReactNode, RefObject } from "react";

import type { AttachedTag } from "./queries/change-image-tag";

import { AssignedTag } from "@/features/images/ui/tags/assigned-tag";

type Props = AttachedTag & {
  /** 外すボタンの読み上げ名。 */
  removeLabel: string;
  /** 画像の編集中に取り外しを止めるか。 */
  isDisabled: boolean;
  /** タグを外すときに focus を戻す先。 */
  focusRef?: RefObject<HTMLElement | null>;
  /** 外したタグを入力欄に反映する操作。 */
  onRemove: (tag: AttachedTag, assigned: false) => void;
};

/** 画像に付けたタグを、そのタグのIDで外す。 */
export const RemovableTag = ({
  id,
  name,
  removeLabel,
  isDisabled,
  focusRef,
  onRemove,
}: Props): ReactNode => (
  <AssignedTag
    name={name}
    removeLabel={removeLabel}
    isDisabled={isDisabled}
    onRemove={() => {
      focusRef?.current?.focus();
      onRemove({ id, name }, false);
    }}
  />
);
