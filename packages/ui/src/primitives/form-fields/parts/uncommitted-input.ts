/** 日付や数値の入力に、確定前の入力があるかを調べるための handle。 */
export type UncommittedInputHandle = {
  /** まだ値になっていない、入力途中の内容があるかを返す。 */
  readonly isUncommitted: () => boolean;
};
