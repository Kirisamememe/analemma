import type { ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Text } from "@analemma/ui/typography";

import { type MessageKey, useTranslate } from "@/i18n/use-translate";

/** 保存できなかった画像。 */
type Problem = {
  /** 画像のファイル名。 */
  readonly name: string;
  /** 保存できなかった理由の訳のキー。 */
  readonly message: MessageKey;
  /** その画像を開く操作。 */
  readonly show: (() => void) | undefined;
};

type Props = {
  /** 保存できなかった画像と、その理由(無ければ何も出さない)。 */
  problem: Problem | undefined;
};

/** 入力を保存できなかった画像の名前と理由と、その画像を開く操作。 */
export const UploadProblem = ({ problem }: Props): ReactNode => {
  const t = useTranslate();

  if (!problem) return null;

  return (
    <VStack align="start" gap={0} role="alert">
      <Text tone="danger">
        {t("imageUpload.problem", {
          name: problem.name,
          message: t(problem.message),
        })}
      </Text>
      {problem.show && (
        <Button onPress={problem.show}>{t("imageUpload.editImage")}</Button>
      )}
    </VStack>
  );
};
