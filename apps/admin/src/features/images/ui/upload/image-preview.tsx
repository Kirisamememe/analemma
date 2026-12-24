import { memo, type ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";
import { Icon } from "@analemma/ui/primitives/graphics";
import { Text } from "@analemma/ui/typography";

import { useImagePreview } from "./hooks/use-image-preview";

/** 画像のプレビューに渡す値。 */
type Props = {
  /** 画像のファイルか配信用の URL。 */
  source: File | string;
  /** 元のファイルを表示できないときに使う配信用の URL。 */
  previewUrl?: string | undefined;
  /** プレビューの代わりに出す文言。 */
  missing: string;
};

const PreviewContent = ({ source, previewUrl, missing }: Props): ReactNode => {
  const preview = useImagePreview(source, previewUrl);

  if (preview) {
    const { attach, key, onError, src } = preview;
    return (
      <img
        alt=""
        className="block h-full w-auto max-w-none rounded-xs group-focus-visible:focus-ring-flush"
        key={key}
        onError={onError}
        ref={attach}
        src={src}
      />
    );
  }

  return (
    <HStack
      as="span"
      className={[
        "aspect-image h-full",
        "rounded-xs bg-surface-muted px-2 text-fg group-focus-visible:focus-ring-flush",
      ]}
      gap={2}
      justify="center"
      wrap={false}
    >
      <Icon name="image-off" />
      <Text as="span" variant="caption">
        {missing}
      </Text>
    </HStack>
  );
};

/** カルーセルに並べる画像の、プレビューか、表示できないときの文言。 */
export const ImagePreview = memo(PreviewContent);
