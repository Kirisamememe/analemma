import { type ReactNode, useRef } from "react";

import { useImageFilter } from "../filters/hooks/use-image-filter";
import { type EmptyMessage, ImagesSection } from "../images-section";
import type { GalleryOptions } from "../list/gallery-options";

import { ContentContainer } from "@/components/shell/ui/content-container";
import type { ImageScope } from "@/queries/images-query";

const WHOLE_LIBRARY: ImageScope = {};

/** 選べる画像の範囲と、1枚も無いときの案内。 */
export type PickerCandidates = {
  /** 選べる画像の範囲。 */
  scope?: ImageScope | undefined;
  /** 選べる画像が1枚も無いときの案内。 */
  emptyMessage?: EmptyMessage | undefined;
};

type Props = Pick<GalleryOptions, "singleChoice" | "renderChoice"> &
  PickerCandidates;

/** 画像を選ぶ Dialog の絞り込みと一覧。 */
export const ImagePickerBody = ({
  scope = WHOLE_LIBRARY,
  emptyMessage,
  singleChoice,
  renderChoice,
}: Props): ReactNode => {
  const all = useRef<HTMLButtonElement>(null);
  const { options, change, clear } = useImageFilter(all);

  return (
    <ContentContainer>
      <ImagesSection
        options={options}
        scope={scope}
        emptyMessage={emptyMessage}
        singleChoice={singleChoice}
        renderChoice={renderChoice}
        filter={{ all, onChange: change, onClear: clear }}
      />
    </ContentContainer>
  );
};
