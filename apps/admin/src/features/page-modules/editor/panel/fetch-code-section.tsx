import type { ComponentProps, ReactNode } from "react";

import { useToast } from "@analemma/ui/primitives/overlays";

import { CodeBox } from "../../ui/editor/panel/code-box";
import { PanelSection } from "../../ui/editor/panel/panel-section";
import { toFetchCode } from "../logic/fetch-code";
import { ResponseJson } from "../response/response-json";

import { useCopyText } from "@/components/clipboard/hooks/use-copy-text";
import { useTranslate } from "@/i18n/use-translate";

const FAILURE_TOAST_ID = "copy-page-module-code";

/** 公開サイトでこのページモジュールを取得するコードと、受け取る JSON。 */
export const FetchCodeSection = ({
  base,
  kind,
  page,
  values,
}: ComponentProps<typeof ResponseJson>): ReactNode => {
  const t = useTranslate();
  const toast = useToast();
  const code = toFetchCode({ kind: kind.name, slug: values.slug });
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
        <ResponseJson base={base} kind={kind} page={page} values={values} />
      </CodeBox>
    </PanelSection>
  );
};
