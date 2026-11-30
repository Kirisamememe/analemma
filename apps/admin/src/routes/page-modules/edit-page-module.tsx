import { useNavigate, useParams } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { LoadingState } from "@analemma/ui/patterns";
import { Notice } from "@analemma/ui/primitives/notice";

import { EditorFrame } from "./editor-frame";
import { useKind } from "./hooks/use-kind";
import { Titled } from "./titled";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { ErrorState } from "@/components/states/ui/error-state";
import { DeletePageModule } from "@/features/page-modules/editor/frame/delete-page-module";
import { PageModuleEditor } from "@/features/page-modules/editor/page-module-editor";
import {
  pageModuleQueryKey,
  loadPageModule,
} from "@/features/page-modules/editor/queries/page-module-query";

/** ページモジュールと種類の定義を読んで編集する画面。 */
export const EditPageModule = (): ReactNode => {
  const { api } = useAppContext();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams({ from: "/signed-in/page-modules/$id" });

  const query = useApiQuery({
    key: pageModuleQueryKey(id),
    load: () => loadPageModule(api, id),
  });

  const page =
    query._tag === "Loaded" && query.data._tag === "Succeeded"
      ? query.data.data
      : undefined;

  const kind = useKind(page?.kind, page?.content);

  const onDeleted = (): void => {
    void navigate({ to: "/page-modules", ignoreBlocker: true });
  };

  if (
    page !== undefined &&
    kind._tag === "Loaded" &&
    kind.data._tag === "Succeeded"
  ) {
    return (
      <EditorFrame ready>
        <PageModuleEditor
          key={page.id}
          kind={kind.data.data}
          refreshFailure={kind.refreshFailure}
          onDeleted={onDeleted}
          onSaved={() => undefined}
          page={page}
        />
      </EditorFrame>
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
          title={t("fixedPageEditor.loadFailed")}
        />
      );
    }

    return query._tag === "Loaded" && page === undefined ? (
      <Notice tone="warning">{t("fixedPageEditor.pageGone")}</Notice>
    ) : (
      <LoadingState label={t("ui.loading")} layout="form" />
    );
  };

  if (page === undefined || kind._tag === "Loading") {
    return (
      <EditorFrame ready={false}>
        <Titled title={t("fixedPageEditor.edit")}>{unloaded()}</Titled>
      </EditorFrame>
    );
  }

  return (
    <EditorFrame ready={false}>
      <Titled
        actions={
          <DeletePageModule
            isDisabled={kind._tag === "Failed" && kind.isRetrying} // 取り直して編集のフォームに替わると、削除の Dialog ごと消える
            onDeleted={onDeleted}
            page={page}
          />
        }
        description={t("fixedPageEditor.kindOf", { kind: page.kind })}
        title={t("fixedPageEditor.edit")}
      >
        {kind._tag === "Failed" ? (
          <ErrorState
            description={t("fixedPageEditor.kindLoadFailedDescription")}
            isRetrying={kind.isRetrying}
            layout="screen"
            level={2}
            onRetry={kind.retry}
            title={t("fixedPageEditor.kindLoadFailed")}
          />
        ) : (
          <Notice tone="warning">{t("fixedPageEditor.kindGone")}</Notice>
        )}
      </Titled>
    </EditorFrame>
  );
};
