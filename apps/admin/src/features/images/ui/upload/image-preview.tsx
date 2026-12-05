import { memo, type ReactNode } from "react";

import { Text } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { Icon } from "@analemma/ui/primitives/graphics";

import { useImagePreview } from "./hooks/use-image-preview";

/** 画像のプレビューに渡す値。 */
type ImagePreviewProps = {
  /** 画像のファイルか配信用の URL。 */
  source: File | string;
  /** 元のファイルを表示できないときに使う配信用の URL。 */
  previewUrl?: string | undefined;
  /** プレビューの代わりに出す文言。 */
  missing: string;
};

const PreviewContent = ({
  source,
  previewUrl,
  missing,
}: ImagePreviewProps): ReactNode => {
  const preview = useImagePreview(source, previewUrl);

  if (preview) {
    const { attach, key, onError, src } = preview;
    return (
      <img
        alt=""
        className="block h-full w-auto max-w-none rounded-xs group-focus-visible:focus-ring-inset"
        key={key}
        onError={onError}
        ref={attach}
        src={src}
      />
    );
  }

  return (
    <span
      className={merge(
        "flex aspect-image h-full items-center justify-center gap-2",
        "rounded-xs bg-surface-muted px-2 group-focus-visible:focus-ring-inset",
      )}
    >
      <Icon name="image-off" />
      <Text as="span" variant="caption">
        {missing}
      </Text>
    </span>
  );
};

/** カルーセルに並べる画像の、プレビューか、表示できないときの文言。 */
export const ImagePreview = memo(PreviewContent);
