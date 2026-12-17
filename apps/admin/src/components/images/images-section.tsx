import type { ReactNode, RefObject } from "react";

import { VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";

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
import { ImageRows } from "@/components/images/ui/image-rows";
import { ImageRowsPlaceholder } from "@/components/images/ui/image-rows-placeholder";
import { EmptyState } from "@/components/states/ui/empty-state";
import { ErrorState } from "@/components/states/ui/error-state";
import { useTranslate } from "@/i18n/use-translate";
import {
  imagePickerKey,
  imagesListKey,
  type ImageListOptions,
  type ImageScope,
  loadImagesPage,
} from "@/queries/images-query";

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
  /** 空の一覧から絞り込みを解除する操作。 */
  onClearFilters?: (() => void) | undefined;
  /** 一覧を絞り込む条件と並び順。 */
  options?: ImageListOptions;
  /** 一覧の対象にする画像の範囲。 */
  scope?: ImageScope;
  /** 絞り込んでいない一覧が空のときの案内。 */
  emptyMessage?: EmptyMessage | undefined;
  /** 選べる画像が無いときの focus の戻り先。 */
  fallbackFocus?: RefObject<HTMLButtonElement | null>;
};

/** 画像の一覧と、続きを読む操作。 */
export const ImagesSection = ({
  options,
  scope = WHOLE_LIBRARY,
  emptyMessage,
  onClearFilters,
  fallbackFocus,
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

  const { rememberFocus, focusResult, focusList } = useImagePageFocus(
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
    query.refreshFailure === undefined &&
    query.next._tag === "None" &&
    tiles.length === 0;

  const empties = emptyMessage ?? {
    title: t("images.emptyTitle"),
    description: t("images.emptyDescription"),
  };

  const content = empty ? (
    <EmptyState
      actions={
        onClearFilters && (
          <Button size="sm" onPress={onClearFilters}>
            {t("imageFilter.showAll")}
          </Button>
        )
      }
      description={
        onClearFilters === undefined ? empties.description : undefined
      }
      focusRef={(element) => {
        focusResult(0, element);
      }}
      icon="image"
      title={
        onClearFilters === undefined ? empties.title : t("imageFilter.empty")
      }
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
    <VStack gap={8}>
      {query.isPreview !== true && <ConversionWatch pages={pages} />}
      {content}
    </VStack>
  );
};
