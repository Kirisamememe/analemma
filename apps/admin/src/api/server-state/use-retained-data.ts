import { type Query, useQueries, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

const ignore = (): void => undefined;

const withoutFetching = ({ options, queryKey }: Query) => ({
  ...options,
  queryKey,
  enabled: false, // 使う画面がある扱いにするだけで、取得はしない
});

/** 画面を開いている間、指定したキーの取得済みのデータを、表示していなくても捨てずに残す。 */
export const useRetainedData = (
  keys: readonly (readonly unknown[])[],
): void => {
  const client = useQueryClient();

  const [queries] = useState(() =>
    keys
      .flatMap((queryKey) => client.getQueryCache().findAll({ queryKey }))
      .map((query) => withoutFetching(query)),
  );

  useQueries({ queries, combine: ignore });
};
