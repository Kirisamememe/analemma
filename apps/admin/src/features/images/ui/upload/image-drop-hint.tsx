import type { ReactNode } from "react";

import { Text } from "@analemma/ui/layout";
import { OverlayLayer } from "@analemma/ui/primitives/overlays";
import { overlayPanel } from "@analemma/ui/primitives/overlays/overlay-panel-style";
import { tv } from "@analemma/ui/tv";

import { useTranslate } from "@/i18n/use-translate";

const frame = tv({
  base: ["grid place-items-center px-4", "drop-target"],
  variants: {
    page: {
      true: "page-drop-frame md:rounded-surface",
      false: "h-full rounded-surface",
    },
  },
});

type ImageDropHintProps = {
  /** 画像を重ねるページの本文。 */
  page?: HTMLElement;
};

/** 画像を画面に重ねている間、落とすと追加できることを伝える。 */
export const ImageDropHint = ({ page }: ImageDropHintProps): ReactNode => {
  const t = useTranslate();

  return (
    <OverlayLayer container={page}>
      <div className={frame({ page: page !== undefined })}>
        <div
          className={overlayPanel({ className: "rounded-surface px-6 py-4" })}
        >
          <Text variant="label">{t("imageUpload.dropHere")}</Text>
        </div>
      </div>
    </OverlayLayer>
  );
};
