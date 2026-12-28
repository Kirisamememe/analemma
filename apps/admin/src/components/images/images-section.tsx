import { type ReactNode, type Ref, useState } from "react";

import { VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";

import { type ImageFilterActions, ImageFilters } from "./filters/image-filters";
import { isImageFiltered } from "./filters/logic/image-filter";
import { ConversionWatch } from "./list/conversion-watch";
import { GalleryImage } from "./list/gallery-image";
import type { GalleryOptions } from "./list/gallery-options";
import { MoreImages } from "./list/more-images";
import {
  matchesStatus,
  previewImagesPage,
  uniqueImagePages,
} from "./logic/image-pages";

import { useAppContext } from "@/api/app-context";
import { useApiInfiniteQuery } from "@/api/server-state/use-api-infinite-query";
import { ImageRows } from "@/components/images/ui/image-rows";
import { ImageRowsPlaceholder } from "@/components/images/ui/image-rows-placeholder";
import { ListErrorState } from "@/components/states/list-error-state";
import { RefreshFailureNotice } from "@/components/states/refresh-failure-notice";
import { EmptyState } from "@/components/states/ui/empty-state";
import { useTranslate } from "@/i18n/use-translate";
import { IMAGE_LIST_KEYS } from "@/queries/image-list-keys";
import {
  IMAGE_PICKER_KEY,
  imagePickerKey,
  imagesListKey,
  type ImageListOptions,
  type ImageScope,
  loadImagesPage,
} from "@/queries/images-query";

const WHOLE_LIBRARY: ImageScope = {};
const CHOOSABLE: ImageScope = { publishedOnly: true };

/** 画像の一覧に渡す値。 */
type Props = GalleryOptions & {
  /** 一覧を絞り込む条件と並び順。 */
  options?: ImageListOptions;
  /** 一覧の上に置く絞り込みの帯の操作。 */
  filter?: ImageFilterActions | undefined;
  /** 帯と一覧を囲む要素の参照。 */
  rootRef?: Ref<HTMLDivElement> | undefined;
};

const NO_OPTIONS: ImageListOptions = {};

const QUERY_KEYS = [...IMAGE_LIST_KEYS, IMAGE_PICKER_KEY];

/** 絞り込みの帯と、画像の一覧と、続きを読む操作。 */
export const ImagesSection = ({
  options,
  filter,
  rootRef,
  imageHref,
  singleChoice,
  renderChoice,
}: Props): ReactNode => {
  const t = useTranslate();
  const { api } = useAppContext();
  const isPicker = renderChoice !== undefined;
  const scope = isPicker ? CHOOSABLE : WHOLE_LIBRARY;

  const query = useApiInfiniteQuery({
    key: isPicker
      ? imagePickerKey(options ?? {})
      : imagesListKey(options ?? {}),
    load: (cursor) => loadImagesPage(api, { ...options, ...scope, cursor }),
    preview: {
      group: options?.order ?? "uploaded",
      firstPage: (pages) => previewImagesPage(pages, options ?? {}),
    },
    next: ({ nextCursor }) => nextCursor ?? undefined,
  });

  const [listReady, setListReady] = useState(false);

  if (!listReady && query._tag !== "Loading") setListReady(true);

  const list = query._tag === "Failed" ? "failed" : "ready";

  const band = filter && (
    <ImageFilters
      all={filter.all}
      options={options ?? NO_OPTIONS}
      scope={scope}
      list={listReady ? list : "waiting"}
      onChange={filter.onChange}
      onClear={filter.onClear}
    />
  );

  if (query._tag === "Loading") {
    return (
      <VStack gap={4} ref={rootRef}>
        {band}
        <ImageRowsPlaceholder label={t("images.loading")} />
      </VStack>
    );
  }

  if (query._tag === "Failed") {
    return (
      <VStack gap={4} ref={rootRef}>
        {band}
        <ListErrorState keys={QUERY_KEYS} title={t("images.loadFailed")} />
      </VStack>
    );
  }

  const pages = uniqueImagePages(query.pages);

  const tiles = pages.flatMap(({ images }) =>
    images
      .filter((image) => matchesStatus(image, options?.statuses))
      .map((image) => (
        <GalleryImage
          key={image.id}
          image={image}
          imageHref={imageHref}
          renderChoice={renderChoice}
          singleChoice={singleChoice}
        />
      )),
  );

  const empty = query.next._tag === "None" && tiles.length === 0;

  const clearFilters =
    filter !== undefined && isImageFiltered(options ?? NO_OPTIONS)
      ? filter.onClear
      : undefined;

  const empties = isPicker
    ? {
        title: t("imagePicker.emptyTitle"),
        description: t("imagePicker.emptyDescription"),
      }
    : {
        title: t("images.emptyTitle"),
        description: t("images.emptyDescription"),
      };

  const content = empty ? (
    <EmptyState
      actions={
        clearFilters && (
          <Button size="sm" onPress={clearFilters}>
            {t("imageFilter.showAll")}
          </Button>
        )
      }
      description={clearFilters === undefined ? empties.description : undefined}
      icon="image"
      title={
        clearFilters === undefined ? empties.title : t("imageFilter.empty")
      }
    />
  ) : (
    <>
      <ImageRows busy={query.isPreview} label={t("images.title")}>
        {tiles}
      </ImageRows>
      <MoreImages next={query.next} />
    </>
  );

  return (
    <VStack gap={4} ref={rootRef}>
      {band}
      <RefreshFailureNotice keys={QUERY_KEYS} />
      <VStack gap={8}>
        {query.isPreview !== true && <ConversionWatch pages={pages} />}
        {content}
      </VStack>
    </VStack>
  );
};
