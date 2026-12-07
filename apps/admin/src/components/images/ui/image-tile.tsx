import { type ReactNode, type Ref, useId } from "react";

import { VStack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { Link } from "@analemma/ui/primitives/navigation";

import { type DeliveryImages, toTileAspect } from "../logic/delivery-image";
import { type ImageTileBadge, ImageTileBody } from "./image-tile-body";

type ImageTileInteraction =
  | {
      /** 開く画面。 */
      href: string;
      /** リンクの説明と画像の左上に出すタグの名前。 */
      tagNames?: readonly string[] | undefined;
      /** 開くリンクの要素(focus を移すときに使う)。 */
      linkRef?: Ref<HTMLAnchorElement> | undefined;
      /** 画像を選ぶ入力欄(リンクのタイルでは渡さない)。 */
      choice?: undefined;
      /** 1枚の選択用に画像全体を見せるか(リンクのタイルでは渡さない)。 */
      singleChoice?: undefined;
    }
  | {
      /** 開く画面(選択のタイルでは渡さない)。 */
      href?: undefined;
      /** タグの名前(選択のタイルでは渡さない)。 */
      tagNames?: undefined;
      /** 開くリンクの要素(選択のタイルでは渡さない)。 */
      linkRef?: undefined;
      /** 画像を選ぶ入力欄。 */
      choice?: ReactNode;
      /** 1枚の選択用に画像全体を見せるか。 */
      singleChoice?: boolean | undefined;
    };

/** 画像のタイルに渡す値。 */
type Props = ImageTileInteraction & {
  /** タイルの要素。 */
  ref?: Ref<HTMLLIElement> | undefined;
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
  /** タイトルの横に添えるバッジ(無ければ出さない)。 */
  badge?: ImageTileBadge | undefined;
  /** 配信用の画像ができるのを待っているか。 */
  isPending?: boolean | undefined;
  /** タイトルの下に出す日付(無ければ出さない)。 */
  date?: string | undefined;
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
  isPending = false,
  date,
  linkRef,
}: Props): ReactNode => {
  const description = useId();
  const [smallest] = images;

  const aspect =
    singleChoice && smallest
      ? smallest.width / smallest.height
      : toTileAspect(images);

  const linked = href !== undefined;

  const tags =
    tagNames !== undefined && tagNames.length > 0
      ? { id: description, names: tagNames }
      : undefined;

  const body = (
    <ImageTileBody
      tags={tags}
      alt={alt}
      aspect={aspect}
      badge={badge}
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
        "max-w-full grow-(--media-aspect)",
        linked && "motion-safe:image-tile-enter-animation",
      )}
      style={{ "--media-aspect": String(aspect) }}
    >
      {href === undefined ? (
        <VStack
          as="label"
          className="group relative cursor-pointer rounded-control has-focus-visible:focus-ring"
          gap={2}
        >
          {body}
          {choice}
        </VStack>
      ) : (
        <Link
          aria-describedby={tags?.id}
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
