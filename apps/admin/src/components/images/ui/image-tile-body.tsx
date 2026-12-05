import type { ReactNode } from "react";

import { Text } from "@analemma/ui/layout";
import { Badge } from "@analemma/ui/primitives/badge";
import { Icon, MediaLabel, Spinner } from "@analemma/ui/primitives/graphics";
import { VisuallyHidden } from "@analemma/ui/primitives/visually-hidden";

import {
  type DeliveryImages,
  toSrcSet,
  toTileSizes,
} from "../logic/delivery-image";
import { rows } from "./image-rows-style";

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
  const style = rows({ isUntitled, selectable: singleChoice });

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
    <span className={style.body()}>
      <span className={style.frame()}>
        {smallest === undefined ? (
          <span className={style.missing()}>
            {missingIcon}
            <Text as="span" variant="caption">
              {missing}
            </Text>
            {hiddenAlt}
          </span>
        ) : (
          <img
            alt={imageAlt}
            className={style.image()}
            decoding="async"
            height={smallest.height}
            loading="lazy"
            sizes={toTileSizes(aspect)}
            src={smallest.url}
            srcSet={toSrcSet(images)}
            width={smallest.width}
          />
        )}
        <span className={style.shade()} />
        {tagsId !== undefined && (
          <span id={tagsId} aria-hidden="true" className={style.tags()}>
            {tagNames?.map((name) => (
              <MediaLabel key={name}>{name}</MediaLabel>
            ))}
          </span>
        )}
      </span>
      <span className={style.caption()}>
        <span className={style.heading()}>
          <span className={style.title()} title={title ?? undefined}>
            <Text as="span" variant={isUntitled ? "body" : "label"}>
              {title ?? untitled}
            </Text>
          </span>
          {badge !== undefined && (
            <span className={style.badge()}>
              <Badge tone={badgeTone}>{badge}</Badge>
            </span>
          )}
        </span>
        {date !== undefined && (
          <Text as="span" tone="muted" variant="caption">
            {date}
          </Text>
        )}
      </span>
    </span>
  );
};
