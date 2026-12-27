/** 日付や数値の入力に、確定前の入力があるかを尋ねる窓口。 */
export type UncommittedInputHandle = {
  /** まだ値になっていない、打ちかけの入力があるかを返す。 */
  readonly isUncommitted: () => boolean;
};
