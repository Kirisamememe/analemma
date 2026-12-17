import { type ReactNode, type Ref, type RefObject, useState } from "react";

import { VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";

import { type ImageFilterActions, ImageFilters } from "./filters/image-filters";
import { isImageFiltered } from "./filters/logic/image-filter";
import { useImagePageFocus } from "./hooks/use-image-page-focus";
import { ConversionWatch } from "./list/conversion-watch";
import { GalleryImage } from "./list/gallery-image";
import type { GalleryOptions } from "./list/gallery-options";
import { MoreImages } from "./list/more-images";
import {
  lastPageIndex,
  matchesStatus,
  previewImagesPage,
  uniqueImagePages,
} from "./logic/image-pages";

import { useAppContext } from "@/api/app-context";
import { useApiInfiniteQuery } from "@/api/server-state/use-api-infinite-query";
import { ImageRows } from "@/components/images/ui/image-rows";
import { ImageRowsPlaceholder } from "@/components/images/ui/image-rows-placeholder";
import { EmptyState } from "@/components/states/ui/empty-state";
import { ErrorState } from "@/components/states/ui/error-state";
import { useTranslate } from "@/i18n/use-translate";
import {
  imagePickerKey,
  imagesListKey,
  type ImageListOptions,
  loadImagesPage,
} from "@/queries/images-query";

/** 画像の一覧に渡す値。 */
type Props = GalleryOptions & {
  /** 一覧を絞り込む条件と並び順。 */
  options?: ImageListOptions;
  /** 選べる画像が無いときの focus の戻り先。 */
  fallbackFocus?: RefObject<HTMLButtonElement | null>;
  /** 一覧の上に置く絞り込みの帯の操作。 */
  filter?: ImageFilterActions | undefined;
  /** 帯と一覧を囲む要素の参照。 */
  rootRef?: Ref<HTMLDivElement> | undefined;
};

const NO_OPTIONS: ImageListOptions = {};

/** 絞り込みの帯と、画像の一覧と、続きを読む操作。 */
export const ImagesSection = ({
  options,
  fallbackFocus,
  filter,
  rootRef,
  imageHref,
  singleChoice,
  renderChoice,
}: Props): ReactNode => {
  const t = useTranslate();
  const { api } = useAppContext();

  const query = useApiInfiniteQuery({
    key:
      renderChoice === undefined
        ? imagesListKey(options ?? {})
        : imagePickerKey(options ?? {}),
    load: (cursor) => loadImagesPage(api, { ...options, cursor }),
    preview: {
      group: options?.order ?? "uploaded",
      firstPage: (pages) => previewImagesPage(pages, options ?? {}),
    },
    next: ({ nextCursor }) => nextCursor ?? undefined,
  });

  const { rememberFocus, focusResult, focusList } = useImagePageFocus(
    fallbackFocus,
    query._tag === "Loaded" && query.isPreview === true,
  );

  const [listReady, setListReady] = useState(false);

  if (!listReady && query._tag !== "Loading") setListReady(true);

  const band = filter && (
    <ImageFilters
      all={filter.all}
      options={options ?? NO_OPTIONS}
      listReady={listReady}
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
        <ErrorState
          isRetrying={query.isRetrying}
          layout="inline"
          level={2}
          onRetry={() => {
            rememberFocus(0);
            query.retry();
          }}
          title={t("images.loadFailed")}
        />
      </VStack>
    );
  }

  const pages = uniqueImagePages(query.pages);

  const rememberRemoval = (tile: HTMLLIElement | null) => {
    if (tile === null) return;

    return () => {
      if (tile.contains(document.activeElement)) rememberFocus(0);
    };
  };

  const tiles = pages.flatMap(({ images }, pageIndex) =>
    images
      .filter((image) => matchesStatus(image, options?.statuses))
      .map((image, index) => (
        <GalleryImage
          key={image.id}
          ref={options?.statuses === undefined ? undefined : rememberRemoval}
          image={image}
          first={index === 0}
          pageIndex={pageIndex}
          onFirstLink={focusResult}
          imageHref={imageHref}
          renderChoice={renderChoice}
          singleChoice={singleChoice}
        />
      )),
  );

  const empty =
    query.refreshFailure === undefined &&
    query.next._tag === "None" &&
    tiles.length === 0;

  const clearFilters =
    filter !== undefined && isImageFiltered(options ?? NO_OPTIONS)
      ? filter.onClear
      : undefined;

  const title = t(
    clearFilters === undefined ? "images.emptyTitle" : "imageFilter.empty",
  );

  const content = empty ? (
    <EmptyState
      actions={
        clearFilters && (
          <Button size="sm" onPress={clearFilters}>
            {t("imageFilter.showAll")}
          </Button>
        )
      }
      description={
        clearFilters === undefined ? t("images.emptyDescription") : undefined
      }
      focusRef={(element) => {
        focusResult(0, element);
      }}
      icon="image"
      title={title}
    />
  ) : (
    <>
      <ImageRows
        busy={query.isPreview}
        label={t("images.title")}
        listRef={(list) => {
          focusList(list, {
            first: query.refreshFailure === undefined,
            lastPage: lastPageIndex(pages, query.next._tag !== "None"),
          });
        }}
      >
        {tiles}
      </ImageRows>
      {query.refreshFailure !== undefined && (
        <ErrorState
          isRetrying={query.refreshFailure.isRetrying}
          layout="inline"
          level={2}
          onRetry={() => {
            rememberFocus(0);
            query.refreshFailure?.retry();
          }}
          title={t("images.refreshFailed")}
        />
      )}
      <MoreImages
        next={query.next}
        retryRef={(button) => {
          focusResult(pages.length, button);
        }}
        onLoad={() => {
          rememberFocus(pages.length);
        }}
      />
    </>
  );

  return (
    <VStack gap={4} ref={rootRef}>
      {band}
      <VStack gap={8}>
        {query.isPreview !== true && <ConversionWatch pages={pages} />}
        {content}
      </VStack>
    </VStack>
  );
};
