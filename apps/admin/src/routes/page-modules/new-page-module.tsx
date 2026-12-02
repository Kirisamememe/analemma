import { useSearch } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";

import { EditorFrame } from "./editor-frame";
import { KindPicker } from "./kind-picker";
import { NewPageEditor } from "./new-page-editor";
import { Titled } from "./titled";

import { KindGuide } from "@/features/page-modules/ui/kind-guide";

/** 種類を選んでページモジュールを作る画面。 */
export const NewPageModule = (): ReactNode => {
  const { t } = useTranslation();
  const { kind } = useSearch({ from: "/signed-in/page-modules/new" });
  const [picked, setPicked] = useState(false);

  return (
    <EditorFrame>
      {kind === undefined ? (
        <Titled
          description={t("pageModuleEditor.newDescription")}
          title={t("pageModuleEditor.new")}
        >
          <KindPicker
            onPick={() => {
              setPicked(true);
            }}
          />
          <KindGuide />
        </Titled>
      ) : (
        <NewPageEditor name={kind} picked={picked} />
      )}
    </EditorFrame>
  );
};
