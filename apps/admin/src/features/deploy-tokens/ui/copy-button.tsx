import type { ReactNode, Ref } from "react";

import { Cluster } from "@analemma/ui/layout/cluster";
import { merge } from "@analemma/ui/merge";
import { Announcement } from "@analemma/ui/patterns";
import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";

import { useTranslate } from "@/i18n/use-translate";

const faceClassName = "col-start-1 row-start-1";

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
  const hidesIdle = result !== undefined;
  const hidesCopied = result !== "Copied";
  const hidesFailed = result !== "Failed";

  return (
    <>
      <Button onPress={onPress} ref={ref ?? null} tone="primary">
        <span className="grid">
          <Cluster
            as="span"
            aria-hidden={hidesIdle}
            className={merge(faceClassName, hidesIdle && "invisible")}
            gap={2}
            justify="center"
            wrap={false}
          >
            {t("deployTokens.copy")}
          </Cluster>
          <Cluster
            as="span"
            aria-hidden={hidesCopied}
            className={merge(faceClassName, hidesCopied && "invisible")}
            gap={2}
            justify="center"
            wrap={false}
          >
            <Icon name="check" />
            {t("deployTokens.copiedLabel")}
          </Cluster>
          <Cluster
            as="span"
            aria-hidden={hidesFailed}
            className={merge(faceClassName, hidesFailed && "invisible")}
            gap={2}
            justify="center"
            wrap={false}
          >
            <Icon name="circle-alert" />
            {t("deployTokens.copyFailedLabel")}
          </Cluster>
        </span>
      </Button>
      <Announcement>
        {result !== undefined && t(ANNOUNCEMENTS[result])}
      </Announcement>
    </>
  );
};
