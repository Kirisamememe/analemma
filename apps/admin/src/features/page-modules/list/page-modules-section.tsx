import { type ReactNode, useState } from "react";

import { VStack } from "@analemma/ui/layout";
import { Icon } from "@analemma/ui/primitives/graphics";

import { useKinds } from "../kinds/hooks/use-kinds";
import { KINDS_QUERY_KEY } from "../kinds/queries/kinds-query";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { DashedButton } from "@/components/actions/ui/dashed-button";
import { RefreshFailureNotice } from "@/components/states/refresh-failure-notice";
import { EmptyState } from "@/components/states/ui/empty-state";
import { ErrorState } from "@/components/states/ui/error-state";
import { PageModuleItem } from "@/features/page-modules/list/page-module-item";
import {
  PAGE_MODULES_QUERY_KEY,
  loadPageModules,
} from "@/features/page-modules/queries/page-modules-query";
import { PageModuleGrid } from "@/features/page-modules/ui/list/page-module-grid";
import { PageModuleListLoading } from "@/features/page-modules/ui/list/page-module-list-loading";
import { useTranslate } from "@/i18n/use-translate";

const QUERY_KEYS = [PAGE_MODULES_QUERY_KEY, KINDS_QUERY_KEY];

/** ページモジュールの一覧に渡す値。 */
type Props = {
  /** ページモジュールの編集の画面の行き先を作る関数。 */
  hrefOf: (id: string) => string;
  /** ページモジュールの作成の画面を開く関数。 */
  onCreate: () => void;
};

/** ページモジュールの一覧と、公開と非公開の操作。 */
export const PageModulesSection = ({ hrefOf, onCreate }: Props): ReactNode => {
  const t = useTranslate();
  const { api } = useAppContext();
  const [now] = useState(() => new Date());

  const pageModules = useApiQuery({
    key: PAGE_MODULES_QUERY_KEY,
    load: () => loadPageModules(api),
  });

  const kinds = useKinds();

  const kindsRetrying = kinds._tag === "Failed" && kinds.isRetrying;

  const showsPages =
    pageModules._tag === "Loaded" && kinds._tag !== "Loading" && !kindsRetrying;

  const list =
    pageModules._tag === "Loaded" ? pageModules.data.pageModules : [];

  const kindLabels = new Map(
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
      return <PageModuleListLoading />;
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
      return <PageModuleListLoading />;
    }

    if (list.length === 0) {
      return (
        <EmptyState
          description={t("pageModules.emptyDescription")}
          icon="file-text"
          title={t("pageModules.emptyTitle")}
        />
      );
    }

    return (
      <PageModuleGrid>
        {list.map((pageModule) => (
          <PageModuleItem
            key={pageModule.id}
            detail={kindLabels.get(pageModule.kind) ?? pageModule.kind}
            href={hrefOf(pageModule.id)}
            now={now}
            pageModule={pageModule}
          />
        ))}
      </PageModuleGrid>
    );
  };

  return (
    <VStack gap={6}>
      <DashedButton onPress={onCreate}>
        <Icon name="plus" />
        {t("pageModules.create")}
      </DashedButton>
      <VStack gap={4}>
        {showsPages && <RefreshFailureNotice keys={QUERY_KEYS} />}
        {content()}
      </VStack>
    </VStack>
  );
};
