import type { ReactNode } from "react";

import { HStack, VStack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { Button } from "@analemma/ui/primitives/button";
import { ScrollView, SnapItem } from "@analemma/ui/primitives/navigation";
import { Text } from "@analemma/ui/typography";

import { useCarouselSelection } from "./hooks/use-carousel-selection";
import { ImagePreview } from "./image-preview";

/** カルーセルに並べる画像。 */
type CarouselImage = {
  /** 画像を見分ける番号。 */
  id: number;
  /** 画像を選ぶボタンの名前。 */
  name: string;
  /** 画像のファイルか配信用の URL。 */
  source: File | string;
  /** 画像の上に重ねる内容。 */
  overlay?: ReactNode;
  /** 元のファイルを表示できないときに使う配信用の URL。 */
  previewUrl?: string | undefined;
};

/** 画像と選択を受け取るカルーセル。 */
type Props = {
  /** 選択中のファイル名に添える状態や操作。 */
  children?: ReactNode;
  /** 並べる画像。 */
  images: readonly CarouselImage[];
  /** 選択中の画像の番号。 */
  selectedId: number;
  /** 画像を選んだときに呼ぶ関数。 */
  onSelect: (id: number) => void;
  /** 画像の列のアクセシブルな名前。 */
  label: string;
  /** 前の画像を選ぶボタンの名前。 */
  previous: string;
  /** 次の画像を選ぶボタンの名前。 */
  next: string;
  /** 画像を表示できないときの文言。 */
  missing: string;
  /** 選択中の位置と枚数を表す文言。 */
  position: (current: number, total: number) => string;
};

/** 元の縦横比で並んだ画像から1枚を選ぶカルーセル。 */
export const ImageCarousel = ({
  children,
  images,
  selectedId,
  onSelect,
  label,
  previous,
  next,
  missing,
  position,
}: Props): ReactNode => {
  const selection = useCarouselSelection(images, { selectedId, onSelect });

  const {
    index,
    selectedImage,
    attachRail,
    attachFrame,
    attachSelected,
    move,
    previous: selectPrevious,
    next: selectNext,
  } = selection;

  if (!selectedImage) return null;

  return (
    <figure>
      <ScrollView
        inset="panel"
        snap={images.length > 1}
        label={label}
        orientation="horizontal"
        focusRing="outside"
        viewportRef={attachRail}
      >
        <HStack
          aria-label={label}
          as="fieldset"
          className="py-1"
          gap={2}
          wrap={false}
        >
          {images.map((image) => (
            <SnapItem key={image.id} ref={attachFrame(image.id)}>
              <button
                aria-label={image.name}
                aria-pressed={image.id === selectedId}
                className={merge(
                  "block h-image-preview rounded-xs transition-opacity focus-visible:focus-ring",
                  image.id === selectedId
                    ? "outline-2 outline-offset-2 outline-accent"
                    : "image-dimmed",
                )}
                onClick={() => {
                  onSelect(image.id);
                }}
                onKeyDown={move}
                ref={image.id === selectedId ? attachSelected : undefined}
                tabIndex={image.id === selectedId ? 0 : -1}
                type="button"
              >
                <ImagePreview
                  missing={missing}
                  source={image.source}
                  previewUrl={image.previewUrl}
                />
              </button>
              {image.overlay}
            </SnapItem>
          ))}
        </HStack>
      </ScrollView>
      <HStack
        as="figcaption"
        className="px-panel"
        gap={3}
        justify="between"
        wrap={false}
      >
        <VStack gap={0}>
          {children ?? <Text variant="label">{selectedImage.name}</Text>}
        </VStack>
        <HStack
          className="shrink-0 rounded-full bg-surface-muted"
          gap={0}
          wrap={false}
        >
          <Button
            aria-label={previous}
            size="sm"
            tone="quiet"
            rounded="full"
            icon="chevron-left"
            isDisabled={index === 0}
            onPress={selectPrevious}
          />
          <Text
            as="span"
            className="min-w-10 text-center tabular-nums trim-cap-height"
            variant="label"
          >
            {position(index + 1, images.length)}
          </Text>
          <Button
            aria-label={next}
            size="sm"
            tone="quiet"
            rounded="full"
            icon="chevron-right"
            isDisabled={index === images.length - 1}
            onPress={selectNext}
          />
        </HStack>
      </HStack>
    </figure>
  );
};
