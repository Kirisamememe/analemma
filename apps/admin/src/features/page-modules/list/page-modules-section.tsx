import type { ReactNode } from "react";

import { Stack } from "@analemma/ui/layout";
import { EmptyState, LoadingState } from "@analemma/ui/patterns";
import { Button } from "@analemma/ui/primitives/button";
import { ActionList } from "@analemma/ui/primitives/collections";
import { Icon } from "@analemma/ui/primitives/graphics";

import { KindRefreshNotice } from "./kind-refresh-notice";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { ErrorState } from "@/components/states/ui/error-state";
import { PageModuleRow } from "@/features/page-modules/list/page-module-row";
import {
  PAGE_MODULES_QUERY_KEY,
  KIND_STALE_TIME,
  KINDS_QUERY_KEY,
  loadPageModules,
  loadKinds,
} from "@/features/page-modules/queries/page-modules-query";
import { useTranslate } from "@/i18n/use-translate";

/** ページモジュールの一覧に渡す値。 */
type PageModulesSectionProps = {
  /** ページモジュールの編集の画面を開く関数。 */
  onEdit: (id: string) => void;
  /** ページモジュールの作成の画面を開く関数。 */
  onCreate: () => void;
};

/** ページモジュールの一覧と、公開と非公開の操作。 */
export const PageModulesSection = ({
  onEdit,
  onCreate,
}: PageModulesSectionProps): ReactNode => {
  const t = useTranslate();
  const { api } = useAppContext();

  const pageModules = useApiQuery({
    key: PAGE_MODULES_QUERY_KEY,
    load: () => loadPageModules(api),
  });

  const kinds = useApiQuery({
    key: KINDS_QUERY_KEY,
    staleTime: KIND_STALE_TIME,
    onRefreshError: "keepWithRetry",
    load: () => loadKinds(api),
  });

  const kindsRetrying = kinds._tag === "Failed" && kinds.isRetrying;

  const rows =
    pageModules._tag === "Loaded" ? pageModules.data.pageModules : [];

  const labels = new Map(
    kinds._tag === "Loaded"
      ? kinds.data.kinds.map(({ name, label }) => [name, label])
      : [],
  );

  const retryAll = (): void => {
    if (pageModules._tag === "Failed") pageModules.retry();

    if (kinds._tag === "Failed") kinds.retry(); // 種類のラベルも読めていなければ、一緒に取り直す
  };

  const content = (): ReactNode => {
    if (pageModules._tag === "Loading" || kinds._tag === "Loading") {
      return <LoadingState label={t("ui.loading")} layout="list" />;
    }

    if (pageModules._tag === "Failed") {
      return (
        <ErrorState
          isRetrying={pageModules.isRetrying || kindsRetrying}
          layout="inline"
          level={2}
          onRetry={retryAll}
          title={t("pageModules.loadFailed")}
        />
      );
    }

    if (kindsRetrying) {
      return <LoadingState label={t("ui.loading")} layout="list" />;
    }

    if (rows.length === 0) {
      return (
        <EmptyState
          description={t("pageModules.emptyDescription")}
          icon="file-text"
          title={t("pageModules.emptyTitle")}
        />
      );
    }

    return (
      <ActionList>
        {rows.map((page) => (
          <li key={page.id}>
            <PageModuleRow
              kindLabel={labels.get(page.kind) ?? page.kind}
              onEdit={onEdit}
              page={page}
            />
          </li>
        ))}
      </ActionList>
    );
  };

  const kindRefreshFailure =
    kinds._tag === "Loaded" ? kinds.refreshFailure : undefined;

  return (
    <Stack gap={6}>
      <Button size="card" tone="dashed" onPress={onCreate}>
        <Icon name="plus" />
        {t("pageModules.create")}
      </Button>
      <Stack gap={2}>
        {kindRefreshFailure !== undefined && (
          <KindRefreshNotice
            source="list"
            refreshFailure={kindRefreshFailure}
          />
        )}
        {content()}
      </Stack>
    </Stack>
  );
};
