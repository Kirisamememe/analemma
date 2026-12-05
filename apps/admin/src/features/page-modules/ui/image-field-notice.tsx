import type { ReactNode } from "react";

import { Stack, Text } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { Icon, Spinner } from "@analemma/ui/primitives/graphics";

type ImageFieldNoticeProps = {
  /** 配信用の画像ができるのを待っているか。 */
  isPending?: boolean;
  /** 状態の案内文。 */
  message: string;
  /** 取得できた画像の名前と状態のバッジ。 */
  caption?: ReactNode;
};

/** 画像を表示できないときのアイコンと状態の案内。 */
export const ImageFieldNotice = ({
  isPending = false,
  message,
  caption,
}: ImageFieldNoticeProps): ReactNode => {
  const hasCaption = caption !== undefined && caption !== false;

  return (
    <Stack align="center" className="max-w-full min-w-0" gap={3}>
      <span
        className={merge(
          "flex size-control items-center justify-center",
          "rounded-full bg-surface-muted text-fg-muted",
        )}
      >
        {isPending ? <Spinner /> : <Icon name="image-off" size="lg" />}
      </span>
      <Stack align="center" className="max-w-full min-w-0" gap={1}>
        {caption}
        <Text
          variant={hasCaption ? "caption" : "label"}
          tone={hasCaption ? "muted" : "default"}
        >
          {message}
        </Text>
      </Stack>
    </Stack>
  );
};
