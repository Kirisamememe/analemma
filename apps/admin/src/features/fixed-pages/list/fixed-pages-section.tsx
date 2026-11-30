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
import { FixedPageRow } from "@/features/fixed-pages/list/fixed-page-row";
import {
  FIXED_PAGES_QUERY_KEY,
  KIND_STALE_TIME,
  KINDS_QUERY_KEY,
  loadFixedPages,
  loadKinds,
} from "@/features/fixed-pages/queries/fixed-pages-query";
import { useTranslate } from "@/i18n/use-translate";

/** 固定ページの一覧に渡す値。 */
type FixedPagesSectionProps = {
  /** 固定ページの編集の画面を開く関数。 */
  onEdit: (id: string) => void;
  /** 固定ページの作成の画面を開く関数。 */
  onCreate: () => void;
};

/** 固定ページの一覧と、公開と非公開の操作。 */
export const FixedPagesSection = ({
  onEdit,
  onCreate,
}: FixedPagesSectionProps): ReactNode => {
  const t = useTranslate();
  const { api } = useAppContext();

  const pages = useApiQuery({
    key: FIXED_PAGES_QUERY_KEY,
    load: () => loadFixedPages(api),
  });

  const kinds = useApiQuery({
    key: KINDS_QUERY_KEY,
    tabStaleTime: KIND_STALE_TIME,
    load: () => loadKinds(api),
  });

  const kindsRetrying = kinds._tag === "Failed" && kinds.isRetrying;

  const rows = pages._tag === "Loaded" ? pages.data.pageModules : [];

  const labels = new Map(
    kinds._tag === "Loaded"
      ? kinds.data.kinds.map(({ name, label }) => [name, label])
      : [],
  );

  const retryAll = (): void => {
    if (pages._tag === "Failed") pages.retry();

    if (kinds._tag === "Failed") kinds.retry(); // 種類のラベルも読めていなければ、一緒に取り直す
  };

  const content = (): ReactNode => {
    if (pages._tag === "Loading" || kinds._tag === "Loading") {
      return <LoadingState label={t("ui.loading")} layout="list" />;
    }

    if (pages._tag === "Failed") {
      return (
        <ErrorState
          isRetrying={pages.isRetrying || kindsRetrying}
          layout="inline"
          level={2}
          onRetry={retryAll}
          title={t("fixedPages.loadFailed")}
        />
      );
    }

    if (kindsRetrying) {
      return <LoadingState label={t("ui.loading")} layout="list" />;
    }

    if (rows.length === 0) {
      return (
        <EmptyState
          description={t("fixedPages.emptyDescription")}
          icon="file-text"
          title={t("fixedPages.emptyTitle")}
        />
      );
    }

    return (
      <ActionList>
        {rows.map((page) => (
          <li key={page.id}>
            <FixedPageRow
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
        {t("fixedPages.create")}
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
