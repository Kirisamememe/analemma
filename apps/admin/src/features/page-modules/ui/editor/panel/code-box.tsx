import type { ReactNode } from "react";

import { Announcement } from "@analemma/ui/patterns";
import { Text } from "@analemma/ui/typography";

import { SplitAction } from "./split/split-action";
import { SplitBox } from "./split/split-box";
import { SplitRow } from "./split/split-row";

import { useTranslate } from "@/i18n/use-translate";

/** コードの箱に渡す値。 */
type Props = {
  /** コード。 */
  code: string;
  /** コピーできたことを示すか。 */
  isCopied: boolean;
  /** コピーのボタンを押したときに呼ぶ関数。 */
  onCopy: () => void;
  /** コードの下に並べる結果。 */
  children?: ReactNode;
};

/** コードと、その右の端に付くコピーの操作。 */
export const CodeBox = ({
  code,
  isCopied,
  onCopy,
  children,
}: Props): ReactNode => {
  const t = useTranslate();

  return (
    <SplitBox>
      <SplitRow
        action={
          <SplitAction
            icon={isCopied ? "check" : "copy"}
            isDone={isCopied}
            label={t("pageModuleEditor.copyCode")}
            onPress={onCopy}
          />
        }
      >
        <Text
          as="span"
          className="grow self-center px-3 py-2 font-mono"
          variant="caption"
        >
          <code>{code}</code>
        </Text>
      </SplitRow>
      {children !== undefined && <div className="border-t">{children}</div>}
      <Announcement>
        {isCopied && t("pageModuleEditor.codeCopied")}
      </Announcement>
    </SplitBox>
  );
};
