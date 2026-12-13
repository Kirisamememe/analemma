import type { ChangeEvent, ReactNode, Ref } from "react";

/** 複数枚の画像を選ぶチェック欄に渡す値。 */
type Props = {
  /** 選んでいるか。 */
  checked: boolean;
  /** 選べないか。 */
  disabled: boolean;
  /** 同じまとまりの名前。 */
  name: string;
  /** 選べない理由などの補足。 */
  note?: string | false | undefined;
  /** ページを読み込んだ後の focus の移動先。 */
  ref?: Ref<HTMLInputElement> | undefined;
  /** 選び直したときに呼ぶ関数。 */
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
};

/** 一覧の1枚の画像を選ぶチェック欄。 */
export const ImageCheckbox = ({
  checked,
  disabled,
  name,
  note,
  ref,
  onChange,
}: Props): ReactNode => (
  <span>
    <input
      checked={checked}
      disabled={disabled}
      name={name}
      ref={ref}
      type="checkbox"
      onChange={onChange}
    />
    {note}
  </span>
);
