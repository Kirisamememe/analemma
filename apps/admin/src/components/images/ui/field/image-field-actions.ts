import type { Ref } from "react";

/** 画像の項目の操作に渡す値。 */
export type ImageFieldActions = {
  /** 選ぶボタンの文言(選ぶか差し替えるか)。 */
  readonly chooseLabel: string;
  /** 選ぶボタンのアクセシブルな名前。 */
  readonly chooseName: string;
  /** 外すボタンの文言。 */
  readonly removeLabel: string;
  /** 外すボタンのアクセシブルな名前。 */
  readonly removeName: string;
  /** 外すボタンを出すか。 */
  readonly canRemove: boolean;
  /** 選ぶ・外すボタンを無効にするか。 */
  readonly isDisabled: boolean;
  /** 選ぶボタンを説明する誤りの ID。 */
  readonly describedBy: string | undefined;
  /** 選ぶボタンの参照。 */
  readonly trigger: Ref<HTMLButtonElement>;
  /** 画像一覧を開く操作。 */
  readonly onChoose: () => void;
  /** 項目の画像を外す操作。 */
  readonly onRemove: () => void;
};
