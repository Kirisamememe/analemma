import type { QueryClient } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  createRoute,
  createRouter,
  type ParsedLocation,
  type RouterHistory,
} from "@tanstack/react-router";

import {
  createToastStore,
  type ToastStore,
} from "@analemma/ui/primitives/overlays";

import { keepViewData } from "./view-data";

import type { ApiClient } from "@/api/api-types";
import { createQueryClient } from "@/api/create-query-client";
import type { AuthGate } from "@/features/auth/create-auth-gate";
import {
  isPublicPath,
  toLoginSearch,
} from "@/features/auth/logic/login-search";
import type { Authenticator } from "@/features/auth/webauthn";
import type { LocalDatabase } from "@/local-store/local-database";
import { ArticlesPage } from "@/routes/articles/articles-page";
import { EditArticlePage } from "@/routes/articles/edit-article-page";
import { articleSearch } from "@/routes/articles/logic/article-search";
import { editArticleSearch } from "@/routes/articles/logic/edit-article-search";
import { EnrollPage } from "@/routes/auth/enroll-page";
import { LoginPage } from "@/routes/auth/login-page";
import { DeployTokensPage } from "@/routes/deploy-tokens/deploy-tokens-page";
import { NotFoundPage } from "@/routes/errors/not-found-page";
import { SessionErrorPage } from "@/routes/errors/session-error-page";
import { HomePage } from "@/routes/home-page";
import { ImagesPage } from "@/routes/images/images-page";
import { imageSearch } from "@/routes/images/logic/image-search";
import { ImageViewerPage } from "@/routes/images/viewer/image-viewer-page";
import { RootLayout } from "@/routes/layout/root-layout";
import { SignedInLayout } from "@/routes/layout/signed-in-layout";
import { EditPageModule } from "@/routes/page-modules/edit-page-module";
import { NewPageModule } from "@/routes/page-modules/new-page-module";
import { PageModulesPage } from "@/routes/page-modules/page-modules-page";
import { SecurityPage } from "@/routes/security-page";
import { TagsPage } from "@/routes/tags/tags-page";

/** 画面が使う、server・認証器・IndexedDB を操作するためのオブジェクト。 */
export type AppContext = {
  /** server の API。 */
  readonly api: ApiClient;
  /** パスキーの認証器。 */
  readonly authenticator: Authenticator;
  /** ログインの最中に、管理用 API を送らせない gate。 */
  readonly gate: AuthGate;
  /** IndexedDB の DB。 */
  readonly localDatabase: LocalDatabase;
};

/** route が受け取る値。 */
type RouterContext = AppContext & {
  /** server の状態を持つ query client。 */
  readonly queryClient: QueryClient;
  /** 画面遷移の購読と Provider で共有する Toast のストア。 */
  readonly toastStore: ToastStore;
  /** 画像一覧で開いた画像と、開く前のスクロール位置。 */
  readonly imageListPosition: {
    /** 一覧に戻ったときの表示位置。 */
    current?: {
      /** 開いた画像へのリンク。 */
      href: string;
      /** 絞り込みと並び順を適用した一覧での位置。 */
      index?: number;
      /** 開く前の縦方向のスクロール位置。 */
      top: number;
    };
  };
};

const rootRoute = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
  notFoundComponent: NotFoundPage,
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  validateSearch: toLoginSearch,
  component: LoginPage,
});

const enrollRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/enroll",
  component: EnrollPage,
});

/** セッションを確かめる route が受け取る値。 */
type SessionCheck = {
  /** route の context。 */
  readonly context: RouterContext;
};

const checkSession = ({
  context: { api, queryClient },
}: SessionCheck): void => {
  void queryClient
    .query({
      queryKey: ["admin", "session", crypto.randomUUID()],
      queryFn: () => api.admin.session.get(),
      retry: false,
    })
    .catch(() => undefined); // 401 は query client がログインの画面へ移す
};

const signedInRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "signed-in",
  component: SignedInLayout,
  errorComponent: SessionErrorPage,
  beforeLoad: checkSession,
});

const homeRoute = createRoute({
  getParentRoute: () => signedInRoute,
  path: "/",
  component: HomePage,
});

const pageModulesTab = createRoute({
  getParentRoute: () => signedInRoute,
  path: "/page-modules",
});

const pageModulesRoute = createRoute({
  getParentRoute: () => pageModulesTab,
  path: "/",
  component: PageModulesPage,
});

const securityRoute = createRoute({
  getParentRoute: () => signedInRoute,
  path: "/security",
  component: SecurityPage,
});

type NewPageModuleSearch = {
  /** 選んだ種類の名前。 */
  kind?: string;
};

const newPageModuleRoute = createRoute({
  getParentRoute: () => pageModulesTab,
  path: "new",
  staticData: { hasPageBar: true },
  validateSearch: ({ kind }): NewPageModuleSearch => {
    if (typeof kind === "string") return { kind };

    if (typeof kind === "boolean" || kind === null) {
      return { kind: String(kind) };
    }

    return {};
  },
  component: NewPageModule,
});

const editPageModuleRoute = createRoute({
  getParentRoute: () => pageModulesTab,
  path: "$id",
  staticData: { hasPageBar: true },
  component: EditPageModule,
});

const articlesRoute = createRoute({
  getParentRoute: () => signedInRoute,
  path: "/articles",
  validateSearch: articleSearch,
  component: ArticlesPage,
});

const editArticleRoute = createRoute({
  getParentRoute: () => signedInRoute,
  path: "/articles/$id",
  staticData: { fillsScreen: true },
  validateSearch: editArticleSearch,
  component: EditArticlePage,
});

const imagesRoute = createRoute({
  getParentRoute: () => signedInRoute,
  path: "/images",
  validateSearch: imageSearch,
  component: ImagesPage,
});

const tagsRoute = createRoute({
  getParentRoute: () => signedInRoute,
  path: "/tags",
  component: TagsPage,
});

const imageViewerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/images/$id",
  validateSearch: imageSearch,
  component: ImageViewerPage,
  errorComponent: SessionErrorPage,
  beforeLoad: checkSession, // 画像を大きく見せるため、ナビを持つレイアウトの外に置く
});

const deployTokensRoute = createRoute({
  getParentRoute: () => signedInRoute,
  path: "/deploy-tokens",
  component: DeployTokensPage,
});

const routeTree = rootRoute.addChildren([
  loginRoute,
  enrollRoute,
  imageViewerRoute,
  signedInRoute.addChildren([
    homeRoute,
    pageModulesTab.addChildren([
      pageModulesRoute,
      newPageModuleRoute,
      editPageModuleRoute,
    ]),
    articlesRoute,
    editArticleRoute,
    imagesRoute,
    tagsRoute,
    securityRoute,
    deployTokensRoute,
  ]),
]);

/** 管理画面を組み立てるときに渡す値。 */
export type AppDependencies = AppContext & {
  /** 画面の履歴。 */
  readonly history: RouterHistory;
};

const createAppRouter = ({
  history,
  ...context
}: AppDependencies &
  Pick<RouterContext, "queryClient" | "imageListPosition" | "toastStore">) =>
  createRouter({ routeTree, history, context });

/** 管理画面の router。 */
export type AppRouter = ReturnType<typeof createAppRouter>;

/** 組み立てた管理画面の、router と query client。 */
export type AppParts = {
  /** 管理画面の router。 */
  readonly router: AppRouter;
  /** server の状態を持つ query client。 */
  readonly queryClient: QueryClient;
};

const normalizePathname = (pathname: string): string =>
  pathname.toLowerCase().replace(/\/+$/v, "");

const screenOf = ({
  pathname,
  search,
}: Pick<ParsedLocation, "pathname" | "search">): string => {
  const path = normalizePathname(pathname);

  return path === "/page-modules/new" && "kind" in search
    ? `${path}?kind=${String(search.kind)}` // 種類を選ぶ画面と、選んだ後の作成の画面は、パスが同じ
    : path;
};

const inImages = (pathname: string): boolean =>
  pathname === "/images" || pathname.startsWith("/images/");

/** router と、セッションが切れたらログインの画面に移す query client を組み立てる。 */
export const createApp = (dependencies: AppDependencies): AppParts => {
  const queryClient = createQueryClient({
    onUnauthorized: (client) => {
      client.clear();

      if (isPublicPath(router.state.location.pathname)) {
        return;
      }

      void router.navigate({
        to: "/login",
        search: toLoginSearch({ redirect: router.state.location.href }),
        replace: true, // 「戻る」で、セッションの切れた画面に戻らない
      });
    },
  });

  const imageListPosition: RouterContext["imageListPosition"] = {};
  const toastStore = createToastStore();

  const router = createAppRouter({
    ...dependencies,
    queryClient,
    imageListPosition,
    toastStore,
  });

  const viewData = keepViewData(queryClient);

  router.subscribe("onBeforeNavigate", ({ fromLocation, toLocation }) => {
    const target = normalizePathname(toLocation.pathname);

    if (inImages(target)) viewData.enterImages();
    else viewData.leaveImages();

    if (
      fromLocation !== undefined &&
      normalizePathname(fromLocation.pathname) === "/images" &&
      target.startsWith("/images/")
    ) {
      const links = document.querySelectorAll<HTMLAnchorElement>(
        'li a[href^="/images/"]',
      );

      const index = Array.from(links).findIndex(
        (link) => normalizePathname(link.pathname) === target,
      );

      imageListPosition.current = {
        href: target,
        index: Math.max(index, 0),
        top: window.scrollY,
      };
    }
  });
  router.subscribe("onResolved", ({ fromLocation, toLocation }) => {
    if (fromLocation === undefined) return;

    const fromPath = normalizePathname(fromLocation.pathname);
    const toPath = normalizePathname(toLocation.pathname);

    if (screenOf(fromLocation) !== screenOf(toLocation)) {
      toastStore.controller.closeAll({ tone: "danger" });
    }

    if (inImages(fromPath) && !inImages(toPath)) {
      delete imageListPosition.current;
    }
  });

  return { router, queryClient };
};

declare module "@tanstack/react-router" {
  interface Register {
    /** 管理画面の router。 */
    router: AppRouter;
  }

  interface StaticDataRouteOption {
    /** 画面をビューポートの高さに収め、中身を内側でスクロールさせるか。 */
    readonly fillsScreen?: boolean;
    /** 画面の上部に、端まで伸びるバーを持つか。 */
    readonly hasPageBar?: boolean;
  }
}
