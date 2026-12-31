import { useState } from "react";

import {
  changeImageField,
  type ImageFieldAction,
} from "../logic/image-field-change";

/** 画像のフィールドとフォームを結ぶ値。 */
export type ImageFieldInput = {
  /** フォームが保持する画像の ID。 */
  value: string | null;
  /** 画像の変更をフォームに渡す。 */
  onChange: (value: string | null) => void;
};

/** 画像のフィールドの操作をフォームの更新につなぐ。 */
export const useImageField = ({ value, onChange }: ImageFieldInput) => {
  const [open, setOpen] = useState(false);

  const apply = (action: ImageFieldAction) => {
    const next = changeImageField(value, action);

    if (next.value !== value) {
      onChange(next.value);
    }

    setOpen(next.open);
  };

  const press = (action: "choose" | "cancel" | "remove") => () => {
    apply(action);
  };

  return {
    open,
    choose: press("choose"),
    close: press("cancel"),
    confirm: apply,
    remove: press("remove"),
  };
};
