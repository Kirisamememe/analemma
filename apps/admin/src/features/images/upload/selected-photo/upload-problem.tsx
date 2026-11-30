import type { ReactNode } from "react";

import { Text } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";

import type { useUploadDialog } from "../hooks/use-upload-dialog";

import { useTranslate } from "@/i18n/use-translate";

type UploadProblemProps = {
  /** 保存できなかった画像と、その理由(無ければ何も出さない)。 */
  problem: ReturnType<typeof useUploadDialog>["problem"];
};

/** 入力を保存できなかった画像の名前と理由と、その画像を開く操作。 */
export const UploadProblem = ({ problem }: UploadProblemProps): ReactNode => {
  const t = useTranslate();

  if (!problem) return null;

  return (
    <div role="alert">
      <Text tone="danger">
        {t("imageUpload.problem", {
          name: problem.name,
          message: t(problem.message),
        })}
      </Text>
      {problem.show && (
        <Button onPress={problem.show}>{t("imageUpload.editPhoto")}</Button>
      )}
    </div>
  );
};
