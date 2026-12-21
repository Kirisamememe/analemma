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
  isInScope,
  lastPageIndex,
  matchesStatus,
  pagesInScope,
  previewImagesPage,
  uniqueImagePages,
} from "./logic/image-pages";

import { useAppContext } from "@/api/app-context";
import { useApiInfiniteQuery } from "@/api/server-state/use-api-infinite-query";
import { useRefreshFailure } from "@/api/server-state/use-refresh-failure";
import { ImageRows } from "@/components/images/ui/image-rows";
import { ImageRowsPlaceholder } from "@/components/images/ui/image-rows-placeholder";
import { EmptyState } from "@/components/states/ui/empty-state";
import { ErrorState } from "@/components/states/ui/error-state";
import { useTranslate } from "@/i18n/use-translate";
import { IMAGE_COUNTS_KEY } from "@/queries/image-counts-query";
import {
  IMAGE_PICKER_KEY,
  IMAGES_QUERY_KEY,
  imagePickerKey,
  imagesListKey,
  type ImageListOptions,
  type ImageScope,
  loadImagesPage,
} from "@/queries/images-query";
import { tagsQueryKey } from "@/queries/tags-query";

/** 一覧が空のときの案内。 */
export type EmptyMessage = {
  /** 見出し。 */
  readonly title: string;
  /** 補足。 */
  readonly description: string;
};

const WHOLE_LIBRARY: ImageScope = {};

/** 画像の一覧に渡す値。 */
type Props = GalleryOptions & {
  /** 一覧を絞り込む条件と並び順。 */
  options?: ImageListOptions;
  /** 一覧の対象にする画像の範囲。 */
  scope?: ImageScope;
  /** 絞り込んでいない一覧が空のときの案内。 */
  emptyMessage?: EmptyMessage | undefined;
  /** 選べる画像が無いときの focus の戻り先。 */
  fallbackFocus?: RefObject<HTMLButtonElement | null>;
  /** 一覧の上に置く絞り込みの帯の操作。 */
  filter?: ImageFilterActions | undefined;
  /** 帯と一覧を囲む要素の参照。 */
  rootRef?: Ref<HTMLDivElement> | undefined;
};

const NO_OPTIONS: ImageListOptions = {};

const QUERY_KEYS = [
  IMAGES_QUERY_KEY,
  IMAGE_PICKER_KEY,
  IMAGE_COUNTS_KEY,
  tagsQueryKey(),
];

/** 絞り込みの帯と、画像の一覧と、続きを読む操作。 */
export const ImagesSection = ({
  options,
  scope = WHOLE_LIBRARY,
  emptyMessage,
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
        : imagePickerKey(options ?? {}, scope),
    load: (cursor) => loadImagesPage(api, { ...options, ...scope, cursor }),
    preview: {
      group: options?.order ?? "uploaded",
      firstPage: (pages) =>
        previewImagesPage(pagesInScope(pages, scope), options ?? {}),
    },
    next: ({ nextCursor }) => nextCursor ?? undefined,
  });

  const refreshFailure = useRefreshFailure(QUERY_KEYS);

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
      scope={scope}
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

  const canRemove =
    scope.excludesUnpublished === true || options?.statuses !== undefined;

  const rememberRemoval = (tile: HTMLLIElement | null) => {
    if (tile === null) return;

    return () => {
      if (tile.contains(document.activeElement)) rememberFocus(0);
    };
  };

  const tiles = pages.flatMap(({ images }, pageIndex) =>
    images
      .filter(
        (image) =>
          isInScope(image, scope) && matchesStatus(image, options?.statuses),
      )
      .map((image, index) => (
        <GalleryImage
          key={image.id}
          ref={canRemove ? rememberRemoval : undefined}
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
    refreshFailure === undefined &&
    query.next._tag === "None" &&
    tiles.length === 0;

  const clearFilters =
    filter !== undefined && isImageFiltered(options ?? NO_OPTIONS)
      ? filter.onClear
      : undefined;

  const empties = emptyMessage ?? {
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
      focusRef={(element) => {
        focusResult(0, element);
      }}
      icon="image"
      title={
        clearFilters === undefined ? empties.title : t("imageFilter.empty")
      }
    />
  ) : (
    <>
      <ImageRows
        busy={query.isPreview}
        label={t("images.title")}
        listRef={(list) => {
          focusList(list, {
            first: refreshFailure === undefined,
            lastPage: lastPageIndex(pages, query.next._tag !== "None"),
          });
        }}
      >
        {tiles}
      </ImageRows>
      {refreshFailure !== undefined && (
        <ErrorState
          isRetrying={refreshFailure.isRetrying}
          layout="inline"
          level={2}
          onRetry={() => {
            rememberFocus(0);
            refreshFailure.retry();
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
