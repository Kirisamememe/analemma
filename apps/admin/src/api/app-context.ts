import { useRouter } from "@tanstack/react-router";

import type { AppContext } from "@/app";

const contexts = new WeakMap<object, AppContext>();

/** 管理画面の API・認証器・gate・IndexedDB の DB を返す。 */
export const useAppContext = (): AppContext => {
  const source = useRouter().options.context;
  const cached = contexts.get(source);

  if (cached !== undefined) return cached;

  const { api, authenticator, gate, localDatabase } = source;
  const value: AppContext = { api, authenticator, gate, localDatabase };

  contexts.set(source, value);

  return value;
};

/** ログインの画面に移る関数を返す。 */
export const useGoToLogin = (): (() => void) => {
  const router = useRouter();

  return () => {
    void router.navigate({ to: "/login" });
  };
};
