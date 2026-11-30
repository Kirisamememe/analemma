import { useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { Stack } from "@analemma/ui/layout";
import { LoadingState } from "@analemma/ui/patterns";
import { Button } from "@analemma/ui/primitives/button";
import { Notice } from "@analemma/ui/primitives/notice";

import { useKind } from "./hooks/use-kind";
import { Titled } from "./titled";

import { ErrorState } from "@/components/states/ui/error-state";
import { PageModuleEditor } from "@/features/page-modules/editor/page-module-editor";

/** 作成のフォームに渡す値。 */
type NewPageEditorProps = {
  /** 選んだ種類の名前。 */
  name: string;
  /** この画面で種類を選んだか。 */
  picked: boolean;
};

/** 選んだ種類の定義を読み、ページモジュールを作るフォームを出す。 */
export const NewPageEditor = ({
  name,
  picked,
}: NewPageEditorProps): ReactNode => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const kind = useKind(name);

  const choose = (): void => {
    void navigate({ to: "/page-modules/new", search: {} });
  };

  const definition =
    kind._tag === "Loaded" && kind.data._tag === "Succeeded"
      ? kind.data.data
      : undefined;

  const ready = (
    <output className="sr-only">
      {definition !== undefined && t("pageModuleEditor.formReady")}
    </output>
  );

  if (definition === undefined) {
    return (
      <>
        {ready}
        <Titled title={t("pageModuleEditor.new")}>
          {kind._tag === "Loading" && (
            <LoadingState label={t("ui.loading")} layout="form" />
          )}
          {kind._tag === "Failed" && (
            <ErrorState
              description={t("pageModuleEditor.kindLoadFailedDescription")}
              isRetrying={kind.isRetrying}
              layout="screen"
              level={2}
              onRetry={kind.retry}
              title={t("pageModuleEditor.kindLoadFailed")}
            />
          )}
          {kind._tag === "Loaded" && (
            <Stack align="start" gap={3}>
              <Notice tone="warning">{t("pageModuleEditor.kindGone")}</Notice>
              <Button onPress={choose}>
                {t("pageModuleEditor.chooseAgain")}
              </Button>
            </Stack>
          )}
        </Titled>
      </>
    );
  }

  const refreshFailure =
    kind._tag === "Loaded" ? kind.refreshFailure : undefined;

  return (
    <>
      {ready}
      <PageModuleEditor
        key={name}
        kind={definition}
        refreshFailure={refreshFailure}
        picked={picked}
        onSaved={(saved) => {
          void navigate({
            to: "/page-modules/$id",
            params: { id: saved.id },
            replace: true,
            ignoreBlocker: true,
          });
        }}
      />
    </>
  );
};
