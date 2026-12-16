import { type ReactNode, type RefObject, useRef } from "react";

import { VStack } from "@analemma/ui/layout";

import { useImageFilter } from "../filters/hooks/use-image-filter";
import { ImageFilters } from "../filters/image-filters";
import { ImagesSection } from "../images-section";
import type { GalleryOptions } from "../list/gallery-options";

import { isImageFiltered } from "@/components/images/filters/logic/image-filter";
import { ContentContainer } from "@/components/shell/ui/content-container";

type Props = Pick<GalleryOptions, "singleChoice" | "renderChoice"> & {
  /** 非公開の画像を候補から除くか。 */
  excludesUnpublished: boolean;
  /** 選べる画像が無いときの focus の戻り先。 */
  fallbackFocus: RefObject<HTMLButtonElement | null>;
};

/** 画像を選ぶ Dialog の絞り込みと一覧。 */
export const ImagePickerBody = ({
  excludesUnpublished,
  singleChoice,
  fallbackFocus,
  renderChoice,
}: Props): ReactNode => {
  const all = useRef<HTMLButtonElement>(null);
  const { options, change, clear } = useImageFilter(all);

  const shown = excludesUnpublished
    ? { ...options, excludesUnpublished }
    : options;

  const onClearFilters = isImageFiltered(options) ? clear : undefined;

  return (
    <ContentContainer>
      <VStack gap={4}>
        <ImageFilters
          all={all}
          options={shown}
          onClear={clear}
          onChange={change}
        />
        <ImagesSection
          options={shown}
          singleChoice={singleChoice}
          fallbackFocus={fallbackFocus}
          renderChoice={renderChoice}
          onClearFilters={onClearFilters}
        />
      </VStack>
    </ContentContainer>
  );
};
