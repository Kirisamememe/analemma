import { type ReactNode, type RefObject, useRef } from "react";

import { VStack } from "@analemma/ui/layout";

import { useImageFilter } from "../filters/hooks/use-image-filter";
import { ImageFilters } from "../filters/image-filters";
import { type EmptyMessage, ImagesSection } from "../images-section";
import type { GalleryOptions } from "../list/gallery-options";

import { isImageFiltered } from "@/components/images/filters/logic/image-filter";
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
  PickerCandidates & {
    /** 選べる画像が無いときの focus の戻り先。 */
    fallbackFocus: RefObject<HTMLButtonElement | null>;
  };

/** 画像を選ぶ Dialog の絞り込みと一覧。 */
export const ImagePickerBody = ({
  scope = WHOLE_LIBRARY,
  emptyMessage,
  singleChoice,
  fallbackFocus,
  renderChoice,
}: Props): ReactNode => {
  const all = useRef<HTMLButtonElement>(null);
  const { options, change, clear } = useImageFilter(all);
  const onClearFilters = isImageFiltered(options) ? clear : undefined;

  return (
    <ContentContainer>
      <VStack gap={4}>
        <ImageFilters
          all={all}
          options={options}
          scope={scope}
          onClear={clear}
          onChange={change}
        />
        <ImagesSection
          options={options}
          scope={scope}
          emptyMessage={emptyMessage}
          singleChoice={singleChoice}
          fallbackFocus={fallbackFocus}
          renderChoice={renderChoice}
          onClearFilters={onClearFilters}
        />
      </VStack>
    </ContentContainer>
  );
};
