import { useNavigate, useRouter, useSearch } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";

import { EditorFrame } from "./editor-frame";

import { PageTransition } from "@/components/shell/ui/page-transition";
import { TitledSection } from "@/features/page-modules/editor/frame/titled-section";
import { NewPageModuleSection } from "@/features/page-modules/editor/new-page-module-section";
import { KindPicker } from "@/features/page-modules/kinds/kind-picker";

/** 種類を選んでページモジュールを作る画面。 */
export const NewPageModule = (): ReactNode => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const router = useRouter();
  const { kind } = useSearch({ from: "/signed-in/page-modules/new" });
  const [picked, setPicked] = useState(false);

  return (
    <EditorFrame backTo={kind === undefined ? "list" : "kinds"}>
      {kind === undefined ? (
        <PageTransition>
          <TitledSection
            description={t("pageModuleEditor.newDescription")}
            title={t("pageModuleEditor.new")}
          >
            <KindPicker
              onSelect={(name) => {
                setPicked(true);
                void navigate({
                  to: "/page-modules/new",
                  search: { kind: name },
                });
              }}
            />
          </TitledSection>
        </PageTransition>
      ) : (
        <NewPageModuleSection
          name={kind}
          manageTagsHref={router.buildLocation({ to: "/tags" }).href}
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
