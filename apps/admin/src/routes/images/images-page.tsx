import { useNavigate, useRouter, useSearch } from "@tanstack/react-router";
import { type ReactNode, useRef } from "react";

import { ConstrainedBox, VStack } from "@analemma/ui/layout";

import { imageSearch } from "./logic/image-search";
import { useImageListPosition } from "./use-image-list-position";

import { ImageFilters } from "@/components/images/filters/image-filters";
import { isImageFiltered } from "@/components/images/filters/logic/image-filter";
import { ImagesSection } from "@/components/images/images-section";
import { ImageUploads } from "@/features/images/upload/image-uploads";
import type { ImageListOptions } from "@/queries/images-query";

/** 画像を、画像の縦横比を保って並べる画面。 */
export const ImagesPage = (): ReactNode => {
  const restorePosition = useImageListPosition();
  const search = useSearch({ from: "/signed-in/images" });
  const all = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();
  const router = useRouter();

  const change = (update: (current: ImageListOptions) => ImageListOptions) => {
    void navigate({
      from: "/images",
      to: "/images",
      search: (current) => imageSearch(update(current)),
      replace: true,
      resetScroll: false,
    });
  };

  const clear = () => {
    change(({ order }) => ({ order }));
    all.current?.focus();
  };

  const imageHref = (id: string): string =>
    router.buildLocation({ to: "/images/$id", params: { id }, search }).href;

  return (
    <ConstrainedBox width="page">
      <VStack gap={8}>
        <ImageUploads
          imageHref={imageHref}
          manageHref={router.buildLocation({ to: "/tags" }).href}
        />
        <div ref={restorePosition}>
          <VStack gap={4}>
            <ImageFilters
              all={all}
              options={search}
              onClear={clear}
              onChange={change}
            />
            <ImagesSection
              options={search}
              imageHref={imageHref}
              onClearFilters={isImageFiltered(search) ? clear : undefined}
            />
          </VStack>
        </div>
      </VStack>
    </ConstrainedBox>
  );
};
