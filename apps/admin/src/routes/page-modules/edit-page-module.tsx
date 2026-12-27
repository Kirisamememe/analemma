import { useNavigate, useParams, useRouter } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { EditorFrame } from "./editor-frame";

import { EditPageModuleSection } from "@/features/page-modules/editor/edit-page-module-section";

/** ページモジュールと種類の定義を読んで編集する画面。 */
export const EditPageModule = (): ReactNode => {
  const navigate = useNavigate();
  const router = useRouter();
  const { id } = useParams({ from: "/signed-in/page-modules/$id" });

  return (
    <EditorFrame>
      <EditPageModuleSection
        id={id}
        manageTagsHref={router.buildLocation({ to: "/tags" }).href}
        onDeleted={() => {
          void navigate({ to: "/page-modules", ignoreBlocker: true });
        }}
      />
    </EditorFrame>
  );
};
