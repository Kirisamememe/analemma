import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";

import { App } from "@/app";
import type { Authenticator } from "@/features/auth/webauthn";
import type { LocalDatabase } from "@/local-store/local-database";
import type { FakeRoutes } from "@/testing/create-fake-api";
import { createTestApp, type TestAppOptions } from "@/testing/create-test-app";

/** `AppPreview` に渡す値。 */
type AppPreviewProps = {
  /** 最初に開くパス。 */
  path: string;
  /** 作り物の server の応答を作る関数(story を開いたときに1回だけ呼ぶ)。 */
  createRoutes: () => FakeRoutes;
  /** 画像の送信中に作り物の進み具合を通知する。 */
  uploadProgress?: TestAppOptions["uploadProgress"];
  /** 作り物の認証器。 */
  authenticator?: Authenticator;
  /** 開く前に、ブラウザの中の DB に値を置く関数。 */
  seedLocalDatabase?: (localDatabase: LocalDatabase) => void;
};

/** 作り物の server と認証器につないだ管理画面を、story の i18next の instance で描く。 */
export const AppPreview = ({
  path,
  createRoutes,
  uploadProgress,
  authenticator,
  seedLocalDatabase,
}: AppPreviewProps): ReactNode => {
  const { i18n } = useTranslation();

  const [{ router, queryClient }] = useState(() => {
    const app = createTestApp({
      path,
      routes: createRoutes(),
      uploadProgress,
      ...(authenticator === undefined ? {} : { authenticator }),
    });

    seedLocalDatabase?.(app.router.options.context.localDatabase); // 画面が読む前に書き始める

    return app;
  });

  return <App i18n={i18n} queryClient={queryClient} router={router} />;
};
