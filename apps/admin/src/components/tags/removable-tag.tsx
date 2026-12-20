import type { ReactNode, RefObject } from "react";

import { AssignedTag } from "./ui/assigned-tag";

import type { AttachedTag } from "@/queries/tags-query";

type Props = AttachedTag & {
  /** 外すボタンの読み上げ名。 */
  removeLabel: string;
  /** 固定タグにピンを添えるか。 */
  pinned?: boolean;
  /** 変更を送っている間、取り外しを止めるか。 */
  isDisabled: boolean;
  /** タグを外すときに focus を戻す先。 */
  focusRef?: RefObject<HTMLElement | null>;
  /** 外したタグを入力欄に反映する操作。 */
  onRemove: (tag: AttachedTag, assigned: false) => void;
};

/** 付けたタグを、そのタグの ID で外す。 */
export const RemovableTag = ({
  id,
  name,
  pinned = false,
  removeLabel,
  isDisabled,
  focusRef,
  onRemove,
}: Props): ReactNode => (
  <AssignedTag
    name={name}
    pinned={pinned}
    removeLabel={removeLabel}
    isDisabled={isDisabled}
    onRemove={() => {
      focusRef?.current?.focus();
      onRemove({ id, name }, false);
    }}
  />
);
