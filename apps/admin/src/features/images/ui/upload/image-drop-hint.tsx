import type { ReactNode } from "react";

import { Center } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { OverlayLayer } from "@analemma/ui/primitives/overlays";
import { overlayPanel } from "@analemma/ui/primitives/overlays/overlay-panel-style";
import { Text } from "@analemma/ui/typography";

import { useTranslate } from "@/i18n/use-translate";

type Props = {
  /** 画像を重ねるページの本文。 */
  page?: HTMLElement;
};

/** 画像を画面に重ねている間、落とすと追加できることを伝える。 */
export const ImageDropHint = ({ page }: Props): ReactNode => {
  const t = useTranslate();
  const coversPage = page !== undefined;

  return (
    <OverlayLayer container={page}>
      <Center
        className={merge(
          "drop-target px-4",
          coversPage
            ? "page-drop-frame md:rounded-surface"
            : "h-full rounded-surface",
        )}
      >
        <div
          className={overlayPanel({ className: "rounded-surface px-6 py-4" })}
        >
          <Text variant="label">{t("imageUpload.dropHere")}</Text>
        </div>
      </Center>
    </OverlayLayer>
  );
};
