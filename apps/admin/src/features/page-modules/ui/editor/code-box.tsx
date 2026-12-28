import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";
import { Announcement } from "@analemma/ui/patterns";
import { Text } from "@analemma/ui/typography";

import { SplitAction } from "./split/split-action";
import { SplitBox } from "./split/split-box";

import { useTranslate } from "@/i18n/use-translate";

/** コードの箱に渡す値。 */
type Props = {
  /** コード。 */
  code: string;
  /** コピーできたことを示すか。 */
  isCopied: boolean;
  /** コピーのボタンを押したときに呼ぶ関数。 */
  onCopy: () => void;
};

/** コードと、その右の端に付くコピーの操作。 */
export const CodeBox = ({ code, isCopied, onCopy }: Props): ReactNode => {
  const t = useTranslate();

  return (
    <SplitBox>
      <HStack align="stretch" className="min-h-9" gap={0} wrap={false}>
        <Text
          as="span"
          className="grow self-center px-3 py-2 font-mono"
          variant="caption"
        >
          <code>{code}</code>
        </Text>
        <SplitAction
          icon={isCopied ? "check" : "copy"}
          isDone={isCopied}
          label={t("pageModuleEditor.copyCode")}
          onPress={onCopy}
        />
      </HStack>
      <Announcement>
        {isCopied && t("pageModuleEditor.codeCopied")}
      </Announcement>
    </SplitBox>
  );
};
