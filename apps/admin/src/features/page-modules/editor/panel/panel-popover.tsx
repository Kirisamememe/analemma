import { type ComponentProps, type ReactNode, useState } from "react";

import { NarrowPanel } from "../../ui/editor/panel/narrow-panel";
import { EditorPanel } from "./editor-panel";

import { useTranslate } from "@/i18n/use-translate";

/** 狭い画面で帯のボタンから開く、情報の欄。 */
export const PanelPopover = ({
  changes,
  form,
  pageProps,
  onReset,
}: Omit<ComponentProps<typeof EditorPanel>, "onLeave">): ReactNode => {
  const t = useTranslate();
  const [isOpen, setIsOpen] = useState(false);

  const leave = (run: () => void): void => {
    setIsOpen(false);
    requestAnimationFrame(run); // 閉じ始めると、Popover の外にも focus を移せる
  };

  return (
    <NarrowPanel
      isOpen={isOpen}
      label={t("pageModuleEditor.info")}
      onOpenChange={setIsOpen}
    >
      <EditorPanel
        changes={changes}
        form={form}
        onLeave={leave}
        onReset={onReset}
        pageProps={pageProps}
      />
    </NarrowPanel>
  );
};
