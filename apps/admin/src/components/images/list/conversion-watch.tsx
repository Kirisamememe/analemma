import type { ReactNode } from "react";

import { Announcement } from "@analemma/ui/patterns";

import { useConversionWatch } from "../hooks/use-conversion-watch";
import { isConverted } from "../logic/conversion-results";

import { joinSentences } from "@/i18n/join-sentences";
import { useTranslate } from "@/i18n/use-translate";

/** 変換の完了を監視する部品に渡す値。 */
type Props = {
  /** 読み込んだ画像のページ。 */
  pages: Parameters<typeof useConversionWatch>[0];
};

/** 変換中の画像を取り直し、変換の結果をスクリーンリーダーに通知する。 */
export const ConversionWatch = ({ pages }: Props): ReactNode => {
  const t = useTranslate();
  const { isWatching, settled, round } = useConversionWatch(pages);

  if (!isWatching && settled.length === 0) return null;

  return (
    <Announcement revision={round}>
      {joinSentences(
        settled.map((image) =>
          t(
            isConverted(image)
              ? "images.announceConverted"
              : "images.announceUnconverted",
            { title: image.title ?? t("images.untitled") },
          ),
        ),
      )}
    </Announcement>
  );
};
