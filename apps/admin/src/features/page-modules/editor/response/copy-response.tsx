import type { ReactNode } from "react";

import { Announcement } from "@analemma/ui/patterns";
import { useToast } from "@analemma/ui/primitives/overlays";

import { CopyButton } from "../../ui/editor/panel/copy-button";

import { useCopyText } from "@/components/clipboard/hooks/use-copy-text";
import { useTranslate } from "@/i18n/use-translate";

const FAILURE_TOAST_ID = "copy-page-module-response";

/** レスポンスのコピーに渡す値。 */
type Props = {
  /** コピーする JSON(値が届くまでは undefined)。 */
  text: string | undefined;
};

/** 公開サイトが受け取る JSON の全体をコピーするボタン。 */
export const CopyResponse = ({ text = "" }: Props): ReactNode => {
  const t = useTranslate();
  const toast = useToast();
  const { result, copy } = useCopyText(text);
  const isCopied = result === "Copied";

  const copyResponse = async (): Promise<void> => {
    toast.close(FAILURE_TOAST_ID);

    if ((await copy()) === "Failed") {
      toast.show({
        id: FAILURE_TOAST_ID,
        tone: "danger",
        message: t("pageModuleEditor.responseCopyFailed"),
      });
    }
  };

  return (
    <>
      <CopyButton
        isCopied={isCopied}
        isDisabled={text === ""}
        label={t("pageModuleEditor.copyResponse")}
        onCopy={() => {
          void copyResponse();
        }}
      />
      <Announcement>
        {isCopied && t("pageModuleEditor.responseCopied")}
      </Announcement>
    </>
  );
};
