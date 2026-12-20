import { useCallback, useRef, useState } from "react";

import {
  changeImageField,
  type ImageFieldAction,
} from "../logic/image-field-change";

/** 画像の項目とフォームを結ぶ値。 */
export type ImageFieldInput = {
  /** フォームが保持する画像の ID。 */
  value: string | null;
  /** 画像の変更をフォームに渡す。 */
  onChange: (value: string | null) => void;
};

/** 画像の項目の操作をフォームの更新と focus につなぐ。 */
export const useImageField = ({ value, onChange }: ImageFieldInput) => {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const focusWhenAttached = useRef(false); // 外すと、選ぶボタンは別の部品に作り直される

  const attachTrigger = useCallback((button: HTMLButtonElement | null) => {
    trigger.current = button;

    if (button !== null && focusWhenAttached.current) {
      focusWhenAttached.current = false;
      button.focus();
    }
  }, []);

  const retryRef = useCallback((button: HTMLButtonElement | null) => {
    if (button === null) return;

    return () => {
      if (document.activeElement === button) trigger.current?.focus();
    };
  }, []);

  const apply = (action: ImageFieldAction) => {
    const next = changeImageField(value, action);

    if (next.value !== value) {
      onChange(next.value);
    }

    setOpen(next.open);

    if (action === "remove") focusWhenAttached.current = true;
  };

  const press = (action: "choose" | "cancel" | "remove") => () => {
    apply(action);
  };

  return {
    open,
    trigger: attachTrigger,
    retryRef,
    choose: press("choose"),
    close: press("cancel"),
    confirm: apply,
    remove: press("remove"),
  };
};
