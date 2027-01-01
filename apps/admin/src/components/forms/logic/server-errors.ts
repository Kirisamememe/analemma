/** 欄の場所ごとの、server が返したエラーのメッセージ。 */
export type ServerErrors = Readonly<Record<string, string>>;

/** 前の誤りと新しい誤りとで、内容が変わった場所の一覧を返す。 */
export const changedErrorKeys = (
  previous: ReadonlyMap<string, string>,
  next: ServerErrors,
): string[] => {
  const keys = new Set<string>(previous.keys());

  for (const key of Object.keys(next)) {
    keys.add(key);
  }

  return [...keys].filter((key) => previous.get(key) !== next[key]);
};

/** 指定した場所と、その中と、それを含む親の場所のうち、誤りを持つものを返す。 */
export const errorKeysAround = (
  errors: ReadonlyMap<string, string>,
  name: string,
): string[] =>
  [...errors.keys()].filter(
    (key) =>
      key === name || key.startsWith(name + "/") || name.startsWith(key + "/"),
  );

/** 値が変わった欄と、その欄を含む親の場所のうち、誤りを持つものを返す。 */
export const clearedErrorKeys = (
  errors: ReadonlyMap<string, string>,
  name: string,
): string[] =>
  [...errors.keys()].filter(
    (key) => key === name || name.startsWith(key + "/"),
  );
