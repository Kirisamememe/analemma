import type { ReactNode } from "react";

import { Stack } from "@analemma/ui/layout";
import { LoadingState } from "@analemma/ui/patterns";
import { Button } from "@analemma/ui/primitives/button";
import { Notice } from "@analemma/ui/primitives/notice";

import { useKind } from "../kinds/hooks/use-kind";
import { EditorReadyAnnouncement } from "./frame/editor-ready-announcement";
import { TitledSection } from "./frame/titled-section";
import { PageModuleEditor } from "./page-module-editor";

import type { ApiOutputs } from "@/api/api-types";
import { ErrorState } from "@/components/states/ui/error-state";
import { useTranslate } from "@/i18n/use-translate";

type Page = ApiOutputs["admin"]["pageModules"]["get"];

/** 作成の画面に渡す値。 */
type NewPageModuleSectionProps = {
  /** 選んだ種類の名前。 */
  name: string;
  /** この画面で種類を選んだか。 */
  picked: boolean;
  /** 種類を選び直すときに呼ぶ関数。 */
  onChooseAgain: () => void;
  /** 保存できたときに呼ぶ関数。 */
  onSaved: (page: Page) => void;
};

/** 選んだ種類の定義を読み、ページモジュールを作るフォームを出す。 */
export const NewPageModuleSection = ({
  name,
  picked,
  onChooseAgain,
  onSaved,
}: NewPageModuleSectionProps): ReactNode => {
  const t = useTranslate();
  const kind = useKind(name);

  const announcement = (
    <EditorReadyAnnouncement
      ready={kind._tag === "Loaded"}
      message={t("pageModuleEditor.formReady")}
    />
  );

  if (kind._tag !== "Loaded") {
    return (
      <>
        {announcement}
        <TitledSection title={t("pageModuleEditor.new")}>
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
          {kind._tag === "NotFound" && (
            <Stack align="start" gap={3}>
              <Notice tone="warning">{t("pageModuleEditor.kindGone")}</Notice>
              <Button onPress={onChooseAgain}>
                {t("pageModuleEditor.chooseAgain")}
              </Button>
            </Stack>
          )}
        </TitledSection>
      </>
    );
  }

  return (
    <>
      {announcement}
      <PageModuleEditor
        key={name}
        kind={kind.kind}
        refreshFailure={kind.refreshFailure}
        picked={picked}
        onSaved={onSaved}
      />
    </>
  );
};
