import type { ReactNode, Ref } from "react";

import { Announcement } from "@analemma/ui/patterns";
import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";
import { tv } from "@analemma/ui/tv";

import { useTranslate } from "@/i18n/use-translate";

const face = tv({
  base: "col-start-1 row-start-1 flex items-center justify-center gap-2",
  variants: {
    shown: {
      false: "invisible",
    },
  },
});

const ANNOUNCEMENTS = {
  Copied: "deployTokens.copied",
  Failed: "deployTokens.copyFailed",
} as const;

/** コピーのボタンに渡す値。 */
type CopyButtonProps = {
  /** ボタンで返す、コピーした結果。 */
  result: "Copied" | "Failed" | undefined;
  /** 押したときに呼ぶ関数。 */
  onPress: () => void;
  /** ボタンの要素(focus を移すときに使う)。 */
  ref?: Ref<HTMLButtonElement>;
};

/** コピーした結果を文言とアイコンで返す、トークンのコピーのボタン。 */
export const CopyButton = ({
  result,
  onPress,
  ref,
}: CopyButtonProps): ReactNode => {
  const t = useTranslate();
  const isCopied = result === "Copied";

  return (
    <>
      <Button onPress={onPress} ref={ref ?? null} tone="primary">
        <span className="grid">
          <span
            aria-hidden={result !== undefined}
            className={face({ shown: result === undefined })}
          >
            {t("deployTokens.copy")}
          </span>
          <span aria-hidden={!isCopied} className={face({ shown: isCopied })}>
            <Icon name="check" />
            {t("deployTokens.copiedLabel")}
          </span>
          <span
            aria-hidden={result !== "Failed"}
            className={face({ shown: result === "Failed" })}
          >
            <Icon name="circle-alert" />
            {t("deployTokens.copyFailedLabel")}
          </span>
        </span>
      </Button>
      <Announcement>
        {result !== undefined && t(ANNOUNCEMENTS[result])}
      </Announcement>
    </>
  );
};
