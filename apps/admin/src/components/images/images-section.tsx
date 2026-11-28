import type { ReactNode, RefObject } from "react";

import { useImagePageFocus } from "./hooks/use-image-page-focus";
import { ConversionWatch } from "./list/conversion-watch";
import type { GalleryOptions } from "./list/gallery-options";
import { ImagePage } from "./list/image-page";
import { MoreImages } from "./list/more-images";
import { imagePageKey, lastPageIndex } from "./logic/image-pages";

import { useAppContext } from "@/api/app-context";
import { useApiInfiniteQuery } from "@/api/server-state/use-api-infinite-query";
import { ImageRows } from "@/components/images/ui/image-rows";
import { ImageRowsPlaceholder } from "@/components/images/ui/image-rows-placeholder";
import { ErrorState } from "@/components/states/ui/error-state";
import { useTranslate } from "@/i18n/use-translate";
import {
  imagesListKey,
  type ImageListOptions,
  IMAGE_PICKER_KEY,
  loadImagesPage,
} from "@/queries/images-query";
import { Stack } from "@/ui/layout";
import { EmptyState } from "@/ui/patterns";
import { Button } from "@/ui/primitives/button";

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

  const { rememberFocus, focusResult, focusList } =
    useImagePageFocus(fallbackFocus);

  const query = useApiInfiniteQuery({
    key:
      renderChoice === undefined
        ? imagesListKey(options ?? {})
        : IMAGE_PICKER_KEY,
    load: (cursor) => loadImagesPage(api, { ...options, cursor }),
    next: ({ nextCursor }) => nextCursor ?? undefined,
  });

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

  if (
    query.refreshFailure === undefined &&
    query.next._tag === "None" &&
    !query.pages.some((page) => page.images.length > 0)
  ) {
    const title = t(
      onClearFilters === undefined ? "images.emptyTitle" : "imageFilter.empty",
    );

    return (
      <section
        aria-label={title}
        ref={(element) => {
          focusResult(0, element);
        }}
        tabIndex={-1}
      >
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
    );
  }

  return (
    <Stack gap={8}>
      <ConversionWatch pages={query.pages} />
      <ImageRows
        label={t("images.title")}
        listRef={(list) => {
          focusList(list, {
            first: query.refreshFailure === undefined,
            lastPage: lastPageIndex(query.pages, query.next._tag !== "None"),
          });
        }}
      >
        {query.pages.map(
          ({ images }, pageIndex) =>
            images.length > 0 && (
              <ImagePage
                imageHref={imageHref}
                renderChoice={renderChoice}
                singleChoice={singleChoice}
                images={images}
                key={imagePageKey(images, pageIndex)} // 送った写真を先頭に足しても、最初のページを作り直さない
                onFirstLink={focusResult}
                pageIndex={pageIndex}
              />
            ),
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
          focusResult(query.pages.length, button);
        }}
        onLoad={() => {
          rememberFocus(query.pages.length);
        }}
      />
    </Stack>
  );
};
