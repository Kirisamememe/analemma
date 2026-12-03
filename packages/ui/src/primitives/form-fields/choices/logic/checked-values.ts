/** チェックの一覧の1つのうち、値だけ。 */
type Choice<Value extends string> = {
  /** 選んだときに渡す値。 */
  readonly value: Value;
};

/** チェックの一覧から受け取ったキーのうち、選べる値を、選べる値の順で返す。 */
export const checkedValues = <Value extends string>(
  options: readonly Choice<Value>[],
  keys: readonly string[],
): Value[] =>
  options.filter(({ value }) => keys.includes(value)).map(({ value }) => value);
