import type { ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";
import { Announcement } from "@analemma/ui/patterns";
import { Button } from "@analemma/ui/primitives/button";
import { Notice } from "@analemma/ui/primitives/notice";

import { useKind } from "../kinds/hooks/use-kind";
import { EditorLoading } from "../ui/editor/editor-loading";
import { TitledSection } from "./frame/titled-section";
import { PageModuleEditor } from "./page-module-editor";

import type { ApiOutputs } from "@/api/api-types";
import { PageTransition } from "@/components/shell/ui/page-transition";
import { ErrorState } from "@/components/states/ui/error-state";
import { useTranslate } from "@/i18n/use-translate";

type Page = ApiOutputs["admin"]["pageModules"]["get"];

/** 作成の画面に渡す値。 */
type Props = {
  /** 選んだ種類の名前。 */
  name: string;
  /** この画面で種類を選んだか。 */
  picked: boolean;
  /** 固定タグを管理する画面の行き先。 */
  manageTagsHref: string;
  /** 種類を選び直すときに呼ぶ関数。 */
  onChooseAgain: () => void;
  /** 保存できたときに呼ぶ関数。 */
  onSaved: (page: Page) => void;
};

/** 選んだ種類の定義を読み、ページモジュールを作るフォームを出す。 */
export const NewPageModuleSection = ({
  name,
  picked,
  manageTagsHref,
  onChooseAgain,
  onSaved,
}: Props): ReactNode => {
  const t = useTranslate();
  const kind = useKind(name);

  const announcement = (
    <Announcement>
      {kind._tag === "Loaded" && t("pageModuleEditor.formReady")}
    </Announcement>
  );

  if (kind._tag === "Loading") {
    return (
      <>
        {announcement}
        <EditorLoading
          label={t("ui.loading")}
          title={t("pageModuleEditor.new")}
        />
      </>
    );
  }

  if (kind._tag !== "Loaded") {
    return (
      <>
        {announcement}
        <PageTransition>
          <TitledSection title={t("pageModuleEditor.new")}>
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
              <VStack align="start" gap={3}>
                <Notice tone="warning">{t("pageModuleEditor.kindGone")}</Notice>
                <Button onPress={onChooseAgain}>
                  {t("pageModuleEditor.chooseAgain")}
                </Button>
              </VStack>
            )}
          </TitledSection>
        </PageTransition>
      </>
    );
  }

  return (
    <>
      {announcement}
      <PageTransition>
        <PageModuleEditor
          key={name}
          kind={kind.kind}
          manageTagsHref={manageTagsHref}
          picked={picked}
          onChooseAgain={onChooseAgain}
          onSaved={onSaved}
        />
      </PageTransition>
    </>
  );
};
