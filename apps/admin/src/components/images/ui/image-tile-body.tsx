import type { ReactNode } from "react";

import { Cluster, Stack, Text } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { Badge } from "@analemma/ui/primitives/badge";
import { Icon, Spinner } from "@analemma/ui/primitives/graphics";
import { VisuallyHidden } from "@analemma/ui/primitives/visually-hidden";

import {
  type DeliveryImages,
  toSrcSet,
  toTileSizes,
} from "../logic/delivery-image";
import { ImageTileFrame } from "./image-tile-frame";

import { MediaLabel } from "@/components/images/ui/media-label";

/** 画像のタイルの中身に渡す値。 */
export type ImageTileBodyProps = {
  /** 画像の左上に出すタグの名前。 */
  tagNames?: readonly string[] | undefined;
  /** タグの名前をリンクの説明に使うための ID。 */
  tagsId?: string | undefined;
  /** 1枚の選択用に画像全体を見せるか。 */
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
  /** タイトルの横に添えるバッジの文言(無ければ出さない)。 */
  badge?: string | undefined;
  /** バッジの色の用途。 */
  badgeTone: "neutral" | "info" | "danger";
  /** 配信用の画像ができるのを待っているか。 */
  isPending: boolean;
  /** タイトルの下に出す日付(無ければ出さない)。 */
  date?: string | undefined;
};

/** 画像のタイルの、画像の枠と、タイトル・バッジ・日付。 */
export const ImageTileBody = ({
  tagNames,
  tagsId,
  singleChoice,
  images,
  aspect,
  title,
  alt,
  untitled,
  missing,
  badge,
  badgeTone,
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
    <Stack as="span" gap={2}>
      <ImageTileFrame>
        {smallest === undefined ? (
          <Stack
            align="center"
            as="span"
            className={merge(
              "absolute inset-0 justify-center",
              "p-2 text-center text-fg-muted",
            )}
            gap={1}
          >
            {missingIcon}
            <Text as="span" variant="caption">
              {missing}
            </Text>
            {hiddenAlt}
          </Stack>
        ) : (
          <img
            alt={imageAlt}
            className={merge(
              "absolute inset-0 size-full object-cover object-focal",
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
        <span
          className={merge(
            "pointer-events-none absolute inset-0 bg-scrim/10 opacity-0 transition",
            "group-is-hovered:opacity-100",
            singleChoice && "group-hover:opacity-100",
          )}
        />
        {tagsId !== undefined && (
          <Cluster
            align="stretch"
            aria-hidden
            as="span"
            className={[
              "pointer-events-none absolute inset-x-2 top-2",
              "opacity-0 group-is-hovered:opacity-100 group-is-focus-shown:opacity-100 motion-safe:transition-opacity",
            ]}
            gap={1}
            id={tagsId}
          >
            {tagNames?.map((name) => (
              <MediaLabel key={name}>{name}</MediaLabel>
            ))}
          </Cluster>
        )}
      </ImageTileFrame>
      <Stack as="span" className="w-0 min-w-full" gap={0}>
        <Cluster as="span" className="min-w-0" gap={2}>
          <span
            className={merge(
              "w-8 max-w-fit min-w-0 grow truncate",
              singleChoice && "group-has-checked:text-success",
              isUntitled && "text-fg-muted",
            )}
            title={title ?? undefined}
          >
            <Text as="span" variant={isUntitled ? "body" : "label"}>
              {title ?? untitled}
            </Text>
          </span>
          {badge !== undefined && (
            <Cluster
              align="stretch"
              as="span"
              className="max-w-full wrap-anywhere"
              gap={0}
              wrap={false}
            >
              <Badge tone={badgeTone}>{badge}</Badge>
            </Cluster>
          )}
        </Cluster>
        {date !== undefined && (
          <Text as="span" tone="muted" variant="caption">
            {date}
          </Text>
        )}
      </Stack>
    </Stack>
  );
};
