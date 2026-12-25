import type { ReactNode } from "react";

import { HStack, VStack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { Button } from "@analemma/ui/primitives/button";
import { Text } from "@analemma/ui/typography";

import { useImageOverlay } from "./hooks/use-image-overlay";
import type { ImageFieldActions } from "./image-field-actions";

import { MediaLabel } from "@/components/images/ui/media-label";

/** 画像を出す項目に渡す値。 */
type Props = {
  /** 項目の操作。 */
  actions: ImageFieldActions;
  /** 画像の名前。 */
  name: string;
  /** 名前に添える状態の文言。 */
  badge: string | undefined;
  /** 代替テキスト。 */
  alt: string;
  /** 最小の配信用画像の URL。 */
  src: string;
  /** 配信用画像の srcset。 */
  srcSet: string;
  /** 最小の配信用画像の幅。 */
  width: number;
  /** 最小の配信用画像の高さ。 */
  height: number;
};

const actionClassName = [
  "rounded-full bg-scrim/60 text-on-media backdrop-blur-media",
  "has-focus-visible:focus-ring-inset has-focus-visible:bg-scrim/80",
];

/** 画像を出し、hover・focus・タップで、差し替える・外す操作と名前を重ねる。 */
export const ImageFieldPreview = ({
  actions: {
    chooseLabel,
    chooseName,
    removeLabel,
    removeName,
    canRemove,
    isDisabled,
    describedBy,
    trigger,
    onChoose,
    onRemove,
  },
  name,
  badge,
  alt,
  src,
  srcSet,
  width,
  height,
}: Props): ReactNode => {
  const { frame, hover, leave, press, reveal, blur, open } = useImageOverlay();

  return (
    <div
      className="group grid w-full overflow-clip rounded-control @sm:max-w-80"
      ref={frame}
      onPointerEnter={hover}
      onPointerLeave={leave}
      onPointerDownCapture={press}
      onClickCapture={reveal}
      onBlur={blur}
    >
      <img
        alt={alt}
        className={merge(
          "col-start-1 row-start-1 block h-auto min-h-full",
          "max-h-field-image w-full object-cover",
        )}
        decoding="async"
        height={height}
        sizes="(min-width: 42rem) 20rem, 100vw"
        src={src}
        srcSet={srcSet}
        width={width}
      />
      <VStack
        className={merge(
          "relative col-start-1 row-start-1 justify-between scheme-dark",
          "motion-safe:transition-opacity motion-safe:duration-normal motion-safe:ease-standard",
          "pointer-events-none opacity-0 group-has-focus-visible:pointer-events-auto group-has-focus-visible:opacity-100",
          open && "pointer-events-auto opacity-100",
        )}
        gap={2}
      >
        <HStack className="p-2" gap={2} justify="between" wrap={false}>
          <div className={merge(actionClassName)} title={chooseLabel}>
            <Button
              ref={trigger}
              tone="quiet"
              size="md"
              rounded="full"
              icon="arrow-left-right"
              aria-label={chooseName}
              aria-describedby={describedBy}
              isDisabled={isDisabled}
              onPress={onChoose}
            />
          </div>
          {canRemove && (
            <div className={merge(actionClassName)} title={removeLabel}>
              <Button
                tone="quiet"
                size="md"
                rounded="full"
                icon="x"
                aria-label={removeName}
                isDisabled={isDisabled}
                onPress={onRemove}
              />
            </div>
          )}
        </HStack>
        <HStack
          className={merge(
            "max-w-full",
            "w-full image-caption-background px-3 pt-4 pb-2 text-on-media",
            "motion-safe:translate-y-1 motion-safe:transition-transform motion-safe:duration-normal motion-safe:ease-standard",
            "motion-safe:group-has-focus-visible:translate-y-0",
            open && "motion-safe:translate-y-0",
          )}
          gapX={2}
          gapY={1}
        >
          <Text className="line-clamp-2" title={name} variant="label">
            {name}
          </Text>
          {badge !== undefined && <MediaLabel>{badge}</MediaLabel>}
        </HStack>
      </VStack>
    </div>
  );
};
