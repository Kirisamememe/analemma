import type { ChangeEvent, ReactNode } from "react";

/** 複数枚の画像を選ぶチェックボックスに渡す値。 */
type Props = {
  /** 選んでいるか。 */
  checked: boolean;
  /** 選べないか。 */
  disabled: boolean;
  /** 同じグループのチェックボックスで共有する `name`。 */
  name: string;
  /** 選べない理由などの補足。 */
  note?: string | false | undefined;
  /** 選び直したときに呼ぶ関数。 */
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
};

/** 一覧の1枚の画像を選ぶチェックボックス。 */
export const ImageCheckbox = ({
  checked,
  disabled,
  name,
  note,
  onChange,
}: Props): ReactNode => (
  <span>
    <input
      checked={checked}
      disabled={disabled}
      name={name}
      type="checkbox"
      onChange={onChange}
    />
    {note}
  </span>
);
