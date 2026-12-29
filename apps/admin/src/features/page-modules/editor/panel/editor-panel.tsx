import type { ReactNode } from "react";

import { PanelFrame } from "../../ui/editor/panel/panel-frame";
import { PanelRows } from "../../ui/editor/panel/panel-rows";
import { PublicationCard } from "../../ui/editor/panel/publication-card";
import type { ChangeTracker } from "../hooks/use-change-tracker";
import type { EditorForm } from "../hooks/use-editor-form";
import type { EditorBase } from "../logic/flat-content";
import type { PageModuleEditorProps } from "../page-module-editor-props";
import { ResponseJson } from "../response/response-json";
import { ChangedFieldsSection } from "./changed-fields-section";
import { PublicationSection } from "./publication-section";

import { formatDateTime } from "@/i18n/format-date-time";
import { useLocale, useTranslate } from "@/i18n/use-translate";

const NO_DATE = "—";

/** 情報の欄に渡す値。 */
type Props = {
  /** フォームを作ったときに決まる値。 */
  base: EditorBase;
  /** 保存した値との違いを答える store。 */
  changes: ChangeTracker;
  /** 入力を読むフォーム。 */
  form: EditorForm;
  /** 編集するページモジュールと種類。 */
  pageProps: PageModuleEditorProps;
  /** 欄を片付けてから、渡した処理を呼ぶ関数(無ければすぐに呼ぶ)。 */
  onLeave?: ((next: () => void) => void) | undefined;
};

/** 編集するページモジュールの公開状態・日時・変えたフィールドと、公開サイトが受け取るレスポンス。 */
export const EditorPanel = ({
  base,
  changes,
  form,
  pageProps: { kind, page },
  onLeave,
}: Props): ReactNode => {
  const t = useTranslate();
  const locale = useLocale();

  const dateOf = (iso: string | null): string =>
    iso === null ? NO_DATE : formatDateTime(locale, iso);

  const dates = (
    <PanelRows
      rows={[
        ...(page === undefined
          ? []
          : [
              {
                label: t("pageModuleEditor.publishedAt"),
                value: dateOf(page.publishedAt),
              },
              {
                label: t("pageModuleEditor.updatedAt"),
                value: dateOf(page.updatedAt),
              },
              {
                label: t("pageModuleEditor.createdAt"),
                value: dateOf(page.createdAt),
              },
            ]),
        {
          label: t("pageModuleEditor.kindUpdatedAt"),
          value: dateOf(kind.updatedAt),
        },
      ]}
    />
  );

  return (
    <PanelFrame
      details={
        page === undefined ? (
          <PublicationCard isDisabled published={false}>
            {dates}
          </PublicationCard>
        ) : (
          <>
            <PublicationSection published={page.published}>
              {dates}
            </PublicationSection>
            <ChangedFieldsSection changes={changes} onLeave={onLeave} />
          </>
        )
      }
      label={t("pageModuleEditor.info")}
      response={
        <form.Subscribe selector={({ values }) => values}>
          {(values) => (
            <ResponseJson base={base} kind={kind} page={page} values={values} />
          )}
        </form.Subscribe>
      }
    />
  );
};
