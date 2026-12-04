import type { ReactNode, RefObject } from "react";

import { Stack } from "@analemma/ui/layout";
import { EmptyState } from "@analemma/ui/patterns";
import { Button } from "@analemma/ui/primitives/button";

import { useImagePageFocus } from "./hooks/use-image-page-focus";
import { ConversionWatch } from "./list/conversion-watch";
import { GalleryImage } from "./list/gallery-image";
import type { GalleryOptions } from "./list/gallery-options";
import { MoreImages } from "./list/more-images";
import {
  lastPageIndex,
  previewImagesPage,
  visibleImagePages,
} from "./logic/image-pages";

import { useAppContext } from "@/api/app-context";
import { useApiInfiniteQuery } from "@/api/server-state/use-api-infinite-query";
import { ImageRows } from "@/components/images/ui/image-rows";
import { ImageRowsPlaceholder } from "@/components/images/ui/image-rows-placeholder";
import { ErrorState } from "@/components/states/ui/error-state";
import { useTranslate } from "@/i18n/use-translate";
import {
  imagePickerKey,
  imagesListKey,
  type ImageListOptions,
  loadImagesPage,
} from "@/queries/images-query";

/** 画像の一覧に渡す値。 */
type ImagesSectionProps = GalleryOptions & {
  /** 空の一覧から絞り込みを解除する操作。 */
  onClearFilters?: (() => void) | undefined;
  /** 一覧を絞り込む条件と並び順。 */
  options?: ImageListOptions;
  /** 選べる画像が無いときの focus の戻り先。 */
  fallbackFocus?: RefObject<HTMLButtonElement | null>;
};

/** 画像の一覧と、続きを読む操作。 */
export const ImagesSection = ({
  options,
  onClearFilters,
  fallbackFocus,
  imageHref,
  singleChoice,
  renderChoice,
}: ImagesSectionProps): ReactNode => {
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

  const { rememberFocus, focusResult, focusList, focusEmpty, watchTile } =
    useImagePageFocus(
      fallbackFocus,
      query._tag === "Loaded" && query.isPreview === true,
    );

  if (query._tag === "Loading") {
    return <ImageRowsPlaceholder label={t("images.loading")} />;
  }

  if (query._tag === "Failed") {
    return (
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
    );
  }

  const pages = visibleImagePages(query.pages, options?.statuses);

  const convertingTile =
    options?.statuses === undefined ? undefined : watchTile;

  const watch = query.isPreview !== true && (
    <ConversionWatch pages={query.pages} />
  );

  if (
    query.refreshFailure === undefined &&
    query.next._tag === "None" &&
    !pages.some((page) => page.images.length > 0)
  ) {
    const title = t(
      onClearFilters === undefined ? "images.emptyTitle" : "imageFilter.empty",
    );

    return (
      <Stack gap={8}>
        {watch}
        <section aria-label={title} ref={focusEmpty} tabIndex={-1}>
          <EmptyState
            actions={
              onClearFilters && (
                <Button size="sm" onPress={onClearFilters}>
                  {t("imageFilter.showAll")}
                </Button>
              )
            }
            description={
              onClearFilters === undefined
                ? t("images.emptyDescription")
                : undefined
            }
            icon="image"
            title={title}
          />
        </section>
      </Stack>
    );
  }

  return (
    <Stack gap={8}>
      {watch}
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
        {pages.flatMap(({ images }, pageIndex) =>
          images.map((image, index) => (
            <GalleryImage
              key={image.id}
              image={image}
              tileRef={
                image.status === "processing" ? convertingTile : undefined
              }
              first={index === 0}
              pageIndex={pageIndex}
              onFirstLink={focusResult}
              imageHref={imageHref}
              renderChoice={renderChoice}
              singleChoice={singleChoice}
            />
          )),
        )}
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
    </Stack>
  );
};
