import type { ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";

import { ChooseAgainButton } from "../../ui/editor/choose-again-button";
import { KindLine } from "../../ui/editor/kind-line";
import type { SaveReview } from "../changes/hooks/use-save-review";
import type { ChangeTracker } from "../hooks/use-change-tracker";
import type { EditorForm } from "../hooks/use-editor-form";
import type { PageModuleEditorProps } from "../page-module-editor-props";
import { SaveButton } from "./save-button";

import { BarActions } from "@/components/shell/ui/page-bar/bar-actions";
import { BarHeading } from "@/components/shell/ui/page-bar/bar-heading";
import { useTranslate } from "@/i18n/use-translate";

/** 編集画面の見出しに渡す値。 */
type Props = {
  /** 保存した値との違いを答える store。 */
  changes: ChangeTracker;
  /** 保存の前に変更を見せる store。 */
  review: SaveReview;
  /** タイトルの入力を読むフォーム。 */
  form: EditorForm;
  /** 保存のボタンが送るフォームの ID。 */
  formId: string;
  /** 編集するページモジュールと種類。 */
  pageProps: PageModuleEditorProps;
  /** 上部のバーの保存ボタンの左に置く操作。 */
  actions?: ReactNode;
};

/** 入力中のタイトルを出す見出しと種類、上部のバーに出す情報と保存の操作。 */
export const EditorHeader = ({
  changes,
  review,
  form,
  formId,
  pageProps,
  actions,
}: Props): ReactNode => {
  const t = useTranslate();
  const { kind, page, onChooseAgain } = pageProps;
  const untitled = page === undefined ? t("pageModuleEditor.new") : page.title;

  return (
    <>
      <BarActions>
        {actions}
        <SaveButton changes={changes} form={formId} review={review} />
      </BarActions>
      <VStack gap={2}>
        <form.Subscribe selector={({ values }) => values.title.trim()}>
          {(typed) => <BarHeading title={typed === "" ? untitled : typed} />}
        </form.Subscribe>
        <KindLine kind={kind.label} label={t("pageModuleEditor.kind")}>
          {onChooseAgain !== undefined && (
            <ChooseAgainButton onPress={onChooseAgain}>
              {t("pageModuleEditor.chooseAgainShort")}
            </ChooseAgainButton>
          )}
        </KindLine>
      </VStack>
    </>
  );
};
