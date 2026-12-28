import type { ReactNode } from "react";

import { PanelFrame } from "../../ui/editor/panel/panel-frame";
import { PanelRows } from "../../ui/editor/panel/panel-rows";
import { PublicationControl } from "../../ui/editor/panel/publication-control";
import type { ChangeTracker } from "../hooks/use-change-tracker";
import type { EditorForm } from "../hooks/use-editor-form";
import type { PageModuleEditorProps } from "../page-module-editor-props";
import { ChangedFieldsSection } from "./changed-fields-section";
import { FetchCodeSection } from "./fetch-code-section";
import { PublicationSection } from "./publication-section";

import { formatDateTime } from "@/i18n/format-date-time";
import { useLocale, useTranslate } from "@/i18n/use-translate";

const NO_DATE = "—";

/** 情報の欄に渡す値。 */
type Props = {
  /** 保存した値との違いを答える store。 */
  changes: ChangeTracker;
  /** フィールドを保存した値に戻す関数。 */
  onReset: (name: string) => void;
  /** slug の入力を読むフォーム。 */
  form: EditorForm;
  /** 編集するページモジュールと種類。 */
  pageProps: PageModuleEditorProps;
  /** 欄を片付けてから、渡した処理を呼ぶ関数(無ければすぐに呼ぶ)。 */
  onLeave?: ((next: () => void) => void) | undefined;
};

/** 編集するページモジュールの公開状態・日時・変えたフィールドと、公開サイトで取得するコード。 */
export const EditorPanel = ({
  changes,
  onReset,
  form,
  pageProps: { kind, page, onDeleted },
  onLeave,
}: Props): ReactNode => {
  const t = useTranslate();
  const locale = useLocale();

  const dateOf = (iso: string | null): string =>
    iso === null ? NO_DATE : formatDateTime(locale, iso);

  const dates =
    page === undefined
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
        ];

  return (
    <PanelFrame
      details={
        <>
          {page === undefined ? (
            <PublicationControl isDisabled published={false} />
          ) : (
            <PublicationSection onDeleted={onDeleted} page={page} />
          )}
          <PanelRows
            rows={[
              {
                label: t("pageModuleEditor.kindUpdatedAt"),
                value: dateOf(kind.updatedAt),
              },
              ...dates,
            ]}
          />
          {page !== undefined && (
            <ChangedFieldsSection
              changes={changes}
              onLeave={onLeave}
              onReset={onReset}
            />
          )}
        </>
      }
      label={t("pageModuleEditor.info")}
      response={
        <form.Subscribe selector={({ values }) => values.slug}>
          {(slug) => <FetchCodeSection kind={kind.name} slug={slug} />}
        </form.Subscribe>
      }
    />
  );
};
