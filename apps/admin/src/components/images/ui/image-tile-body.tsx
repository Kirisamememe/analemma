import type { ReactNode } from "react";

import { HStack, Overlay, VStack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { Badge } from "@analemma/ui/primitives/badge";
import { Icon, Spinner } from "@analemma/ui/primitives/graphics";
import { VisuallyHidden } from "@analemma/ui/primitives/visually-hidden";
import { Text } from "@analemma/ui/typography";

import {
  type DeliveryImages,
  toSrcSet,
  toTileSizes,
} from "../logic/delivery-image";
import { ImageTileFrame } from "./image-tile-frame";

import { MediaLabel } from "@/components/images/ui/media-label";

/** 画像のタイルに添えるバッジ。 */
export type ImageTileBadge = {
  /** バッジの文言。 */
  readonly label: string;
  /** バッジの色の用途。 */
  readonly tone?: "neutral" | "info" | "danger" | undefined;
};

/** 画像のタイルに表示するタグの組。 */
export type ImageTileTags = {
  /** リンクの説明に使う ID。 */
  readonly id: string;
  /** 左上に重ねるタグの名前。 */
  readonly names: readonly string[];
};

/** 画像のタイルの中身に渡す値。 */
export type ImageTileBodyProps = {
  /** 画像の左上に出すタグ。 */
  tags?: ImageTileTags | undefined;
  /** 1枚だけを選ぶ一覧のタイルとして、画像を切り取らずに全体を表示するか。 */
  singleChoice: boolean;
  /** 配信用の画像(幅の昇順)。 */
  images: DeliveryImages;
  /** 枠の縦横比(幅 ÷ 高さ)。 */
  aspect: number;
  /** タイトル(無ければ null)。 */
  title: string | null;
  /** 画像の alt。 */
  alt?: string | null | undefined;
  /** タイトルが無いときに出す文言。 */
  untitled: string;
  /** 配信用の画像が無いときに出す文言。 */
  missing: string;
  /** タイトルの横に添えるバッジ(無ければ出さない)。 */
  badge?: ImageTileBadge | undefined;
  /** 配信用の画像ができるのを待っているか。 */
  isPending: boolean;
  /** タイトルの下に出す日付(無ければ出さない)。 */
  date?: string | undefined;
};

/** 画像のタイルの、画像の枠と、タイトル・バッジ・日付。 */
export const ImageTileBody = ({
  tags,
  singleChoice,
  images,
  aspect,
  title,
  alt,
  untitled,
  missing,
  badge,
  isPending,
  date,
}: ImageTileBodyProps): ReactNode => {
  const [smallest] = images;
  const isUntitled = title === null;

  const missingIcon = isPending ? (
    <Spinner />
  ) : (
    <Icon name="image-off" size="lg" />
  );

  const distinctAlt = alt && alt !== title ? alt : undefined;

  const hiddenAlt = distinctAlt && (
    <VisuallyHidden>{distinctAlt}</VisuallyHidden>
  );

  const imageAlt = distinctAlt ?? "";

  return (
    <VStack as="span" gap={2}>
      <ImageTileFrame>
        {smallest === undefined ? (
          <VStack
            align="center"
            as="span"
            className={merge(
              "absolute inset-0 justify-center",
              "rounded-control border border-dashed",
              "p-2 text-center text-fg-muted",
            )}
            gap={1}
          >
            {missingIcon}
            <Text as="span" variant="caption">
              {missing}
            </Text>
            {hiddenAlt}
          </VStack>
        ) : (
          <img
            alt={imageAlt}
            className={merge(
              "absolute inset-0 size-full bg-surface-muted object-cover",
              singleChoice && "object-contain",
            )}
            decoding="async"
            height={smallest.height}
            loading="lazy"
            sizes={toTileSizes(aspect)}
            src={smallest.url}
            srcSet={toSrcSet(images)}
            width={smallest.width}
          />
        )}
        <Overlay
          as="span"
          className={merge(
            "bg-scrim/10 opacity-0 transition",
            "group-is-hovered:opacity-100",
            singleChoice && "group-hover:opacity-100",
          )}
        />
        {tags !== undefined && (
          <Overlay
            aria-hidden
            as="span"
            className="opacity-0 group-is-hovered:opacity-100 group-is-focus-shown:opacity-100 motion-safe:transition-opacity"
            id={tags.id}
            placement="top-inset"
          >
            <HStack align="stretch" as="span" gap={1}>
              {tags.names.map((name) => (
                <MediaLabel key={name}>{name}</MediaLabel>
              ))}
            </HStack>
          </Overlay>
        )}
      </ImageTileFrame>
      <VStack as="span" className="w-0 min-w-full" gap={0}>
        <HStack as="span" gap={2}>
          <Text
            as="span"
            className={merge(
              "w-8 max-w-fit grow",
              singleChoice && "group-has-checked:text-success",
            )}
            title={title ?? undefined}
            tone={isUntitled ? "muted" : "default"}
            truncate
            variant={isUntitled ? "body" : "label"}
          >
            {title ?? untitled}
          </Text>
          {badge !== undefined && (
            <Badge
              className="max-w-full wrap-anywhere"
              tone={badge.tone ?? "neutral"}
            >
              {badge.label}
            </Badge>
          )}
        </HStack>
        {date !== undefined && (
          <Text as="span" tone="muted" variant="caption">
            {date}
          </Text>
        )}
      </VStack>
    </VStack>
  );
};
