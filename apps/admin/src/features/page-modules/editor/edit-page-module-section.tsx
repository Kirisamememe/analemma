import type { ReactNode } from "react";

import { LoadingState } from "@analemma/ui/patterns";
import { Notice } from "@analemma/ui/primitives/notice";

import { useKind } from "../kinds/hooks/use-kind";
import { DeletePageModule } from "./frame/delete-page-module";
import { EditorReadyAnnouncement } from "./frame/editor-ready-announcement";
import { TitledSection } from "./frame/titled-section";
import { PageModuleEditor } from "./page-module-editor";
import {
  loadPageModule,
  pageModuleQueryKey,
} from "./queries/page-module-query";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { ErrorState } from "@/components/states/ui/error-state";
import { useTranslate } from "@/i18n/use-translate";

/** 編集の画面に渡す値。 */
type EditPageModuleSectionProps = {
  /** 編集するページモジュールの ID。 */
  id: string;
  /** 削除できたときに呼ぶ関数。 */
  onDeleted: () => void;
};

/** ページモジュールと種類の定義を読んで編集するフォームを出す。 */
export const EditPageModuleSection = ({
  id,
  onDeleted,
}: EditPageModuleSectionProps): ReactNode => {
  const { api } = useAppContext();
  const t = useTranslate();

  const query = useApiQuery({
    key: pageModuleQueryKey(id),
    load: () => loadPageModule(api, id),
  });

  const page =
    query._tag === "Loaded" && query.data._tag === "Succeeded"
      ? query.data.data
      : undefined;

  const kind = useKind(page?.kind, page?.content);
  const isReady = page !== undefined && kind._tag === "Loaded";

  const announcement = (
    <EditorReadyAnnouncement
      ready={isReady}
      message={t("pageModuleEditor.editReady")}
    />
  );

  if (page !== undefined && kind._tag === "Loaded") {
    return (
      <>
        {announcement}
        <PageModuleEditor
          key={page.id}
          kind={kind.kind}
          refreshFailure={kind.refreshFailure}
          onDeleted={onDeleted}
          onSaved={() => undefined}
          page={page}
        />
      </>
    );
  }

  const unloaded = (): ReactNode => {
    if (query._tag === "Failed") {
      return (
        <ErrorState
          isRetrying={query.isRetrying}
          layout="screen"
          level={2}
          onRetry={query.retry}
          title={t("pageModuleEditor.loadFailed")}
        />
      );
    }

    return query._tag === "Loaded" && page === undefined ? (
      <Notice tone="warning">{t("pageModuleEditor.pageGone")}</Notice>
    ) : (
      <LoadingState label={t("ui.loading")} layout="form" />
    );
  };

  if (page === undefined || kind._tag === "Loading") {
    return (
      <>
        {announcement}
        <TitledSection title={t("pageModuleEditor.edit")}>
          {unloaded()}
        </TitledSection>
      </>
    );
  }

  const retryable =
    kind._tag === "Failed" || kind._tag === "Incompatible" ? kind : undefined;

  return (
    <>
      {announcement}
      <TitledSection
        actions={
          <DeletePageModule
            isDisabled={retryable !== undefined && retryable.isRetrying} // 取り直して編集のフォームに替わると、削除の Dialog ごと消える
            onDeleted={onDeleted}
            page={page}
          />
        }
        description={t("pageModuleEditor.kindOf", { kind: page.kind })}
        title={t("pageModuleEditor.edit")}
      >
        {retryable === undefined ? (
          <Notice tone="warning">{t("pageModuleEditor.kindGone")}</Notice>
        ) : (
          <ErrorState
            description={t("pageModuleEditor.kindLoadFailedDescription")}
            isRetrying={retryable.isRetrying}
            layout="screen"
            level={2}
            onRetry={retryable.retry}
            title={t("pageModuleEditor.kindLoadFailed")}
          />
        )}
      </TitledSection>
    </>
  );
};
