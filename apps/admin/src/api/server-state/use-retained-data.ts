import {
  type QueryClient,
  QueryObserver,
  useQueryClient,
} from "@tanstack/react-query";
import { useState, useSyncExternalStore } from "react";

type Keys = readonly (readonly unknown[])[];

const readNothing = (): undefined => undefined;
const ignore = (): void => undefined;

const createRetainer = (client: QueryClient, keys: Keys) => ({
  subscribe: () => {
    const observers = keys
      .flatMap((queryKey) => client.getQueryCache().findAll({ queryKey }))
      .map(
        ({ options, queryKey }) =>
          new QueryObserver(client, { ...options, queryKey, enabled: false }), // 使う画面がある扱いにするだけで、取得はしない
      );

    for (const observer of observers) {
      observer.subscribe(ignore);
    }

    return (): void => {
      for (const observer of observers) {
        observer.destroy();
      }
    };
  },
});

/** 画面を開いている間、指定したキーの取得済みのデータを、表示していなくても捨てずに残す。 */
export const useRetainedData = (keys: Keys): void => {
  const client = useQueryClient();
  const [retainer] = useState(() => createRetainer(client, keys));

  useSyncExternalStore(retainer.subscribe, readNothing);
};
