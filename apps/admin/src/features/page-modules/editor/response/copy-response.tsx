import type { ReactNode } from "react";

import { Announcement } from "@analemma/ui/patterns";
import { useToast } from "@analemma/ui/primitives/overlays";

import { CopyButton } from "../../ui/editor/panel/copy-button";

import { useCopyText } from "@/components/clipboard/hooks/use-copy-text";
import { useTranslate } from "@/i18n/use-translate";

const FAILURE_TOAST_ID = "copy-page-module-response";

/** レスポンスのコピーに渡す値。 */
type Props = {
  /** コピーする JSON を書く関数(値が届くまでは undefined)。 */
  write: (() => string) | undefined;
};

/** 公開サイトが受け取る JSON の全体をコピーするボタン。 */
export const CopyResponse = ({ write }: Props): ReactNode => {
  const t = useTranslate();
  const toast = useToast();
  const { result, copy } = useCopyText();
  const isCopied = result === "Copied";

  const copyResponse = async (text: string): Promise<void> => {
    toast.close(FAILURE_TOAST_ID);

    if ((await copy(text)) === "Failed") {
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
        isDisabled={write === undefined}
        label={t("pageModuleEditor.copyResponse")}
        onCopy={() => {
          if (write !== undefined) void copyResponse(write());
        }}
      />
      <Announcement>
        {isCopied && t("pageModuleEditor.responseCopied")}
      </Announcement>
    </>
  );
};
