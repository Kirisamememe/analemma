import {
  createMemoryHistory,
  type RouterHistory,
} from "@tanstack/react-router";
import { IDBFactory, IDBKeyRange } from "fake-indexeddb";

import { createApiClient } from "@/api/create-api-client";
import { type AppParts, createApp } from "@/app";
import {
  createAuthGate,
  gateAdminRequests,
} from "@/features/auth/create-auth-gate";
import type { Authenticator } from "@/features/auth/webauthn";
import {
  type LocalDatabase,
  openLocalDatabase,
} from "@/local-store/local-database";
import {
  type FakeRoutes,
  type FakeUploadProgress,
  createFakeApi,
} from "@/testing/create-fake-api";

/** 組み立てる管理画面の条件。 */
export type TestAppOptions = {
  /** 最初に開くパス。 */
  readonly path: string;
  /** fake の server の応答。 */
  readonly routes: FakeRoutes;
  /** 画像の送信中に fake の進捗を通知する。 */
  readonly uploadProgress?: FakeUploadProgress | undefined;
  /** fake の認証器。 */
  readonly authenticator?: Authenticator;
  /** 画面の履歴(省くと、最初に開くパスから始まる memory の履歴)。 */
  readonly history?: RouterHistory;
  /** IndexedDB の DB(省くと、fake の IndexedDB を app ごとに新しく作る)。 */
  readonly localDatabase?: LocalDatabase;
};

/** 組み立てた管理画面と、確かめるためのもの。 */
export type TestApp = AppParts & {
  /** 画面の履歴。 */
  readonly history: RouterHistory;
  /** 呼ばれた procedure のパスの並び。 */
  readonly calls: readonly string[];
};

const NO_AUTHENTICATOR: Authenticator = {
  authenticate: () => Promise.resolve({ _tag: "Cancelled" }),
  register: () => Promise.resolve({ _tag: "Cancelled" }),
};

/** fake の server と認証器につないだ、管理画面の router と query client を作る。 */
export const createTestApp = ({
  path,
  routes,
  uploadProgress,
  authenticator = NO_AUTHENTICATOR,
  history = createMemoryHistory({ initialEntries: [path] }),
  localDatabase = openLocalDatabase({
    indexedDB: new IDBFactory(),
    IDBKeyRange,
  }),
}: TestAppOptions): TestApp => {
  const { calls, fetch } = createFakeApi(routes, uploadProgress);
  const gate = createAuthGate();

  const api = createApiClient({
    origin: "http://localhost:5173",
    fetch: gateAdminRequests(gate, fetch),
  });

  const app = createApp({ history, api, authenticator, gate, localDatabase });
  const { queries, ...defaults } = app.queryClient.getDefaultOptions();

  app.queryClient.setDefaultOptions({
    ...defaults,
    queries: { ...queries, retryDelay: 0 }, // 失敗した取得を、本番と同じ回数だけ、待たずにやり直す
  });

  return { ...app, history, calls };
};
