import type { ReactNode } from "react";

import { isPresetKind } from "../../kinds/logic/kind-sections";
import { ChooseAgainButton } from "../../ui/editor/choose-again-button";
import { PanelFrame } from "../../ui/editor/panel-frame";
import { PanelRows } from "../../ui/editor/panel-rows";
import { PublicationControl } from "../../ui/editor/publication-control";
import type { PageModuleEditorProps } from "../page-module-editor-props";
import { PublicationSection } from "./publication-section";

import { formatDateTime } from "@/i18n/format-date-time";
import { useLocale, useTranslate } from "@/i18n/use-translate";

const NO_DATE = "—";

/** 情報の欄に渡す値。 */
type Props = {
  /** 編集するページモジュールと種類。 */
  pageProps: PageModuleEditorProps;
};

/** 編集するページモジュールの公開状態・種類・日時。 */
export const EditorPanel = ({
  pageProps: { kind, page, onChooseAgain },
}: Props): ReactNode => {
  const t = useTranslate();
  const locale = useLocale();
  const isPreset = isPresetKind(kind.name);

  const kindValue = (
    <>
      {kind.label}
      {onChooseAgain !== undefined && (
        <ChooseAgainButton onPress={onChooseAgain}>
          {t("pageModuleEditor.chooseAgainShort")}
        </ChooseAgainButton>
      )}
    </>
  );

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
    <PanelFrame label={t("pageModuleEditor.info")}>
      {page === undefined ? (
        <PublicationControl isDisabled published={false} />
      ) : (
        <PublicationSection page={page} />
      )}
      <PanelRows
        rows={[
          { label: t("pageModuleEditor.kind"), value: kindValue },
          {
            label: t("pageModuleEditor.kindOrigin"),
            value: t(
              isPreset
                ? "pageModuleEditor.presetKinds"
                : "pageModuleEditor.customKinds",
            ),
          },
          {
            label: t("pageModuleEditor.kindUpdatedAt"),
            value: dateOf(kind.updatedAt),
          },
          ...dates,
        ]}
      />
    </PanelFrame>
  );
};
