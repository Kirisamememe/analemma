import type { ReactNode } from "react";

import { Announcement } from "@analemma/ui/patterns";
import { Notice } from "@analemma/ui/primitives/notice";

import { useKind } from "../kinds/hooks/use-kind";
import { EditorLoading } from "../ui/editor/editor-loading";
import { DeletePageModule } from "./frame/delete-page-module";
import { TitledSection } from "./frame/titled-section";
import { PageModuleEditor } from "./page-module-editor";
import {
  loadPageModule,
  pageModuleQueryKey,
} from "./queries/page-module-query";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { BarActions } from "@/components/shell/ui/page-bar/bar-actions";
import { PageTransition } from "@/components/shell/ui/page-transition";
import { ErrorState } from "@/components/states/ui/error-state";
import { useTranslate } from "@/i18n/use-translate";

/** 編集の画面に渡す値。 */
type Props = {
  /** 編集するページモジュールの ID。 */
  id: string;
  /** 固定タグを管理する画面の行き先。 */
  manageTagsHref: string;
  /** 削除できたときに呼ぶ関数。 */
  onDeleted: () => void;
};

/** ページモジュールと種類の定義を読んで編集するフォームを出す。 */
export const EditPageModuleSection = ({
  id,
  manageTagsHref,
  onDeleted,
}: Props): ReactNode => {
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

  const kind = useKind(page?.kind);
  const isReady = page !== undefined && kind._tag === "Loaded";

  const announcement = (
    <Announcement>{isReady && t("pageModuleEditor.editReady")}</Announcement>
  );

  if (page !== undefined && kind._tag === "Loaded") {
    return (
      <>
        {announcement}
        <PageTransition>
          <PageModuleEditor
            key={page.id}
            kind={kind.kind}
            manageTagsHref={manageTagsHref}
            onDeleted={onDeleted}
            onSaved={() => undefined}
            page={page}
          />
        </PageTransition>
      </>
    );
  }

  if (
    query._tag === "Loading" ||
    (page !== undefined && kind._tag === "Loading")
  ) {
    return (
      <>
        {announcement}
        <EditorLoading
          label={t("ui.loading")}
          title={t("pageModuleEditor.edit")}
        />
      </>
    );
  }

  if (page === undefined) {
    return (
      <>
        {announcement}
        <PageTransition>
          <TitledSection title={t("pageModuleEditor.edit")}>
            {query._tag === "Failed" ? (
              <ErrorState
                isRetrying={query.isRetrying}
                layout="screen"
                level={2}
                onRetry={query.retry}
                title={t("pageModuleEditor.loadFailed")}
              />
            ) : (
              <Notice tone="warning">{t("pageModuleEditor.pageGone")}</Notice>
            )}
          </TitledSection>
        </PageTransition>
      </>
    );
  }

  const failure = kind._tag === "Failed" ? kind : undefined;

  return (
    <>
      {announcement}
      <BarActions>
        <DeletePageModule
          isDisabled={failure !== undefined && failure.isRetrying} // 取り直して編集のフォームに替わると、削除の Dialog ごと消える
          onDeleted={onDeleted}
          page={page}
        />
      </BarActions>
      <PageTransition>
        <TitledSection
          description={t("pageModuleEditor.kindOf", { kind: page.kind })}
          title={page.title}
        >
          {failure === undefined ? (
            <Notice tone="warning">{t("pageModuleEditor.kindGone")}</Notice>
          ) : (
            <ErrorState
              description={t("pageModuleEditor.kindLoadFailedDescription")}
              isRetrying={failure.isRetrying}
              layout="screen"
              level={2}
              onRetry={failure.retry}
              title={t("pageModuleEditor.kindLoadFailed")}
            />
          )}
        </TitledSection>
      </PageTransition>
    </>
  );
};
