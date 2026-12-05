import { type ReactNode, type Ref, useId } from "react";

import { Stack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { Link } from "@analemma/ui/primitives/navigation";

import { type DeliveryImages, toTileAspect } from "../logic/delivery-image";
import { ImageTileBody } from "./image-tile-body";

/** 画像のタイルに渡す値。 */
type ImageTileProps = {
  /** タイルの要素。 */
  ref?: Ref<HTMLLIElement> | undefined;
  /** 1枚の選択用に画像全体を見せるか。 */
  singleChoice?: boolean | undefined;
  /** リンクの説明と画像の左上に出すタグの名前。 */
  tagNames?: readonly string[] | undefined;
  /** 開く画面。 */
  href?: string | undefined;
  /** 画像を選ぶ入力欄。 */
  choice?: ReactNode;
  /** 配信用の画像(幅の昇順)。 */
  images: DeliveryImages;
  /** タイトル(無ければ null)。 */
  title: string | null;
  /** 画像の alt。 */
  alt?: string | null;
  /** タイトルが無いときに出す文言。 */
  untitled: string;
  /** 配信用の画像が無いときに出す文言。 */
  missing: string;
  /** タイトルの横に添えるバッジの文言(無ければ出さない)。 */
  badge?: string | undefined;
  /** バッジの色の用途。 */
  badgeTone?: "neutral" | "info" | "danger" | undefined;
  /** 配信用の画像ができるのを待っているか。 */
  isPending?: boolean | undefined;
  /** タイトルの下に出す日付(無ければ出さない)。 */
  date?: string | undefined;
  /** 開くリンクの要素(focus を移すときに使う)。 */
  linkRef?: Ref<HTMLAnchorElement> | undefined;
};

/** 画像と、タイトル・バッジ・日付を出し、押すと開くタイル。 */
export const ImageTile = ({
  href,
  ref,
  singleChoice = false,
  tagNames,
  choice,
  images,
  title,
  alt,
  untitled,
  missing,
  badge,
  badgeTone = "neutral",
  isPending = false,
  date,
  linkRef,
}: ImageTileProps): ReactNode => {
  const description = useId();
  const [smallest] = images;

  const aspect =
    singleChoice && smallest
      ? smallest.width / smallest.height
      : toTileAspect(images);

  const linked = href !== undefined;

  const hasTags = tagNames !== undefined && tagNames.length > 0;
  const describedBy = hasTags ? description : undefined;

  const body = (
    <ImageTileBody
      tagNames={tagNames}
      tagsId={describedBy}
      alt={alt}
      aspect={aspect}
      badge={badge}
      badgeTone={badgeTone}
      date={date}
      images={images}
      isPending={isPending}
      missing={missing}
      singleChoice={singleChoice}
      title={title}
      untitled={untitled}
    />
  );

  return (
    <li
      ref={ref}
      className={merge(
        "min-w-0 grow-(--media-aspect)",
        linked && "motion-safe:image-tile-enter-animation",
      )}
      style={{ "--media-aspect": String(aspect) }}
    >
      {href === undefined ? (
        <Stack
          as="label"
          className="group relative cursor-pointer rounded-control has-focus-visible:focus-ring"
          gap={2}
        >
          {body}
          {choice}
        </Stack>
      ) : (
        <Link
          aria-describedby={describedBy}
          href={href}
          ref={linkRef}
          variant="block"
        >
          {body}
        </Link>
      )}
    </li>
  );
};
