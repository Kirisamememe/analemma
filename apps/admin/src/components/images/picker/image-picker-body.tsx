import { type ReactNode, useRef } from "react";

import { useImageFilter } from "../filters/hooks/use-image-filter";
import { ImagesSection } from "../images-section";
import type { GalleryOptions } from "../list/gallery-options";

import { ContentContainer } from "@/components/shell/ui/content-container";

type Props = Pick<GalleryOptions, "singleChoice" | "renderChoice">;

/** 画像を選ぶ Dialog の絞り込みと一覧。 */
export const ImagePickerBody = ({
  singleChoice,
  renderChoice,
}: Props): ReactNode => {
  const all = useRef<HTMLButtonElement>(null);
  const { options, change, clear } = useImageFilter(all);

  return (
    <ContentContainer>
      <ImagesSection
        options={options}
        singleChoice={singleChoice}
        renderChoice={renderChoice}
        filter={{ all, onChange: change, onClear: clear }}
      />
    </ContentContainer>
  );
};
