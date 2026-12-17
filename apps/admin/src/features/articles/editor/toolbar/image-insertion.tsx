import { type ReactNode, useState } from "react";

import { ImageCaptionDialog } from "./image-caption-dialog";

import { ImagePicker } from "@/components/images/image-picker";
import { useTranslate } from "@/i18n/use-translate";
import type { ImageScope, ImageSummary } from "@/queries/images-query";

const INSERTABLE: ImageScope = { excludesUnpublished: true };

/** 画像を選んで差し込む操作に渡す値。 */
type Props = {
  /** 操作を始めているか。 */
  isOpen: boolean;
  /** 選んだ画像と、入れたキャプションを受け取る。 */
  onInsert: (image: ImageSummary, caption: string) => void;
  /** 操作をやめる。 */
  onClose: () => void;
};

/** 画像を1枚選ぶ画面と、選んだ画像のキャプションを受け取る Dialog を、順に出す。 */
export const ImageInsertion = ({
  isOpen,
  onInsert,
  onClose,
}: Props): ReactNode => {
  const t = useTranslate();
  const [chosen, setChosen] = useState<ImageSummary>();
  const isPicking = isOpen && chosen === undefined;
  const isCaptioning = isOpen && chosen !== undefined;

  return (
    <>
      {isPicking && (
        <ImagePicker
          scope={INSERTABLE}
          emptyMessage={{
            title: t("articles.editor.image.emptyTitle"),
            description: t("articles.editor.image.emptyDescription"),
          }}
          mode="single"
          onClose={onClose}
          onConfirm={setChosen}
        />
      )}
      <ImageCaptionDialog
        isOpen={isCaptioning}
        onClose={onClose}
        onInsert={(caption) => {
          if (chosen !== undefined) onInsert(chosen, caption);
        }}
      />
    </>
  );
};
