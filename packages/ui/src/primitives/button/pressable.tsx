import type { ReactNode, Ref } from "react";
import { Button as AriaButton } from "react-aria-components";

import { type ClassName, merge } from "@analemma/ui/merge";

/** 論理上のボタンに渡す値。 */
export type PressableProps = {
  /** 送信先のフォームの ID。 */
  form?: string | undefined;
  /** フォームを送るボタンか。 */
  type?: "button" | "submit";
  /** 送信中か(押せなくし、`data-pending` を付ける)。 */
  isPending?: boolean | undefined;
  /** 押せないか。 */
  isDisabled?: boolean | undefined;
  /** 押したときに呼ぶ関数。 */
  onPress?: (() => void) | undefined;
  /** ボタンの要素(focus を移すときに使う)。 */
  ref?: Ref<HTMLButtonElement> | undefined;
  /** アクセシブルな名前。 */
  "aria-label"?: string | undefined;
  /** 切り替えボタンの選択状態。 */
  "aria-pressed"?: boolean | undefined;
  /** 開閉する領域の ID。 */
  "aria-controls"?: string | undefined;
  /** 領域が展開されているか。 */
  "aria-expanded"?: boolean | undefined;
  /** ボタンを説明する要素の ID。 */
  "aria-describedby"?: string | undefined;
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
  /** ボタンの中身。 */
  children: ReactNode;
};

/** 見た目を持たない論理上のボタン。 */
export const Pressable = ({
  type = "button",
  form,
  isPending,
  isDisabled,
  onPress,
  ref,
  "aria-label": ariaLabel,
  "aria-pressed": pressed,
  "aria-controls": controls,
  "aria-expanded": expanded,
  "aria-describedby": describedBy,
  className,
  children,
}: PressableProps): ReactNode => {
  const attributes = {
    ...(pressed === undefined ? {} : { "aria-pressed": pressed }),
    ...(expanded === undefined ? {} : { "aria-expanded": expanded }),
    ...(controls === undefined ? {} : { "aria-controls": controls }),
    ...(ariaLabel === undefined ? {} : { "aria-label": ariaLabel }),
    ...(describedBy === undefined ? {} : { "aria-describedby": describedBy }),
    ...(form === undefined ? {} : { form }),
    ...(ref === undefined ? {} : { ref }),
    ...(isDisabled === undefined ? {} : { isDisabled }),
    ...(isPending === undefined ? {} : { isPending }),
    ...(onPress === undefined
      ? {}
      : {
          onPress: () => {
            onPress();
          },
        }),
  };

  return (
    <AriaButton
      className={merge("outline-hidden is-focus-shown:focus-ring", className)}
      type={type}
      {...attributes}
    >
      {children}
    </AriaButton>
  );
};
