import type { ReactNode, Ref } from "react";

import { Center, HStack, ZStack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { Announcement } from "@analemma/ui/patterns";
import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";

import { useTranslate } from "@/i18n/use-translate";

const ANNOUNCEMENTS = {
  Copied: "deployTokens.copied",
  Failed: "deployTokens.copyFailed",
} as const;

/** コピーのボタンに渡す値。 */
type Props = {
  /** ボタンで返す、コピーした結果。 */
  result: "Copied" | "Failed" | undefined;
  /** 押したときに呼ぶ関数。 */
  onPress: () => void;
  /** ボタンの要素(focus を移すときに使う)。 */
  ref?: Ref<HTMLButtonElement>;
};

/** コピーした結果を文言とアイコンで返す、トークンのコピーのボタン。 */
export const CopyButton = ({ result, onPress, ref }: Props): ReactNode => {
  const t = useTranslate();
  const hidesIdle = result !== undefined;
  const hidesCopied = result !== "Copied";
  const hidesFailed = result !== "Failed";

  return (
    <>
      <Button onPress={onPress} ref={ref ?? null} tone="primary">
        <ZStack as="span">
          <Center
            aria-hidden={hidesIdle}
            as="span"
            className={merge(hidesIdle && "invisible")}
          >
            {t("deployTokens.copy")}
          </Center>
          <HStack
            as="span"
            aria-hidden={hidesCopied}
            className={merge(hidesCopied && "invisible")}
            gap={2}
            justify="center"
            wrap={false}
          >
            <Icon name="check" />
            {t("deployTokens.copiedLabel")}
          </HStack>
          <HStack
            as="span"
            aria-hidden={hidesFailed}
            className={merge(hidesFailed && "invisible")}
            gap={2}
            justify="center"
            wrap={false}
          >
            <Icon name="circle-alert" />
            {t("deployTokens.copyFailedLabel")}
          </HStack>
        </ZStack>
      </Button>
      <Announcement>
        {result !== undefined && t(ANNOUNCEMENTS[result])}
      </Announcement>
    </>
  );
};
