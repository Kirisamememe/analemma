import type { ReactNode } from "react";

import { useToast } from "@analemma/ui/primitives/overlays";

import { CodeBox } from "../../ui/editor/panel/code-box";
import { PanelSection } from "../../ui/editor/panel/panel-section";
import { toFetchCode } from "../logic/fetch-code";

import { useCopyText } from "@/components/clipboard/hooks/use-copy-text";
import { useTranslate } from "@/i18n/use-translate";

const FAILURE_TOAST_ID = "copy-page-module-code";

/** 取得のコードの欄に渡す値。 */
type Props = {
  /** 種類の名前。 */
  kind: string;
  /** 入力中の slug。 */
  slug: string;
  /** コードの下に出す、受け取る結果。 */
  children: ReactNode;
};

/** 公開サイトでこのページモジュールを取得するコードと、コピーの操作。 */
export const FetchCodeSection = ({
  kind,
  slug,
  children,
}: Props): ReactNode => {
  const t = useTranslate();
  const toast = useToast();
  const code = toFetchCode({ kind, slug });
  const { result, copy } = useCopyText(code);

  const copyCode = async (): Promise<void> => {
    toast.close(FAILURE_TOAST_ID);

    if ((await copy()) === "Failed") {
      toast.show({
        id: FAILURE_TOAST_ID,
        tone: "danger",
        message: t("pageModuleEditor.codeCopyFailed"),
      });
    }
  };

  return (
    <PanelSection title={t("pageModuleEditor.fetchCode")}>
      <CodeBox
        code={code}
        isCopied={result === "Copied"}
        onCopy={() => {
          void copyCode();
        }}
      >
        {children}
      </CodeBox>
    </PanelSection>
  );
};
