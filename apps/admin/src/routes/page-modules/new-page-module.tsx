import { useNavigate, useSearch } from "@tanstack/react-router";
import { type ReactNode, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { EditorFrame } from "./editor-frame";

import { TitledSection } from "@/features/page-modules/editor/frame/titled-section";
import { NewPageModuleSection } from "@/features/page-modules/editor/new-page-module-section";
import { KindPicker } from "@/features/page-modules/kinds/kind-picker";
import { KindGuide } from "@/features/page-modules/ui/kind-guide";

/** 種類を選んでページモジュールを作る画面。 */
export const NewPageModule = (): ReactNode => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { kind } = useSearch({ from: "/signed-in/page-modules/new" });
  const [picked, setPicked] = useState(false);
  const backLink = useRef<HTMLAnchorElement>(null);

  return (
    <EditorFrame backLinkRef={backLink}>
      {kind === undefined ? (
        <TitledSection
          description={t("pageModuleEditor.newDescription")}
          title={t("pageModuleEditor.new")}
        >
          <KindPicker
            onFocusFallback={() => {
              backLink.current?.focus();
            }}
            onSelect={(name) => {
              setPicked(true);
              void navigate({
                to: "/page-modules/new",
                search: { kind: name },
              });
            }}
          />
          <KindGuide />
        </TitledSection>
      ) : (
        <NewPageModuleSection
          name={kind}
          picked={picked}
          onChooseAgain={() => {
            void navigate({ to: "/page-modules/new", search: {} });
          }}
          onSaved={(saved) => {
            void navigate({
              to: "/page-modules/$id",
              params: { id: saved.id },
              replace: true,
              ignoreBlocker: true,
            });
          }}
        />
      )}
    </EditorFrame>
  );
};
