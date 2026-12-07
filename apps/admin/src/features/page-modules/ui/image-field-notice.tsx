import type { ReactNode } from "react";

import { Cluster, VStack } from "@analemma/ui/layout";
import { Icon, Spinner } from "@analemma/ui/primitives/graphics";
import { Text } from "@analemma/ui/typography";

type Props = {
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
}: Props): ReactNode => {
  const hasCaption = caption !== undefined && caption !== false;

  return (
    <VStack align="center" className="max-w-full" gap={3}>
      <Cluster
        as="span"
        className="size-control rounded-full bg-surface-muted text-fg-muted"
        gap={0}
        justify="center"
        wrap={false}
      >
        {isPending ? <Spinner /> : <Icon name="image-off" size="lg" />}
      </Cluster>
      <VStack align="center" className="max-w-full" gap={1}>
        {caption}
        <Text
          variant={hasCaption ? "caption" : "label"}
          tone={hasCaption ? "muted" : "default"}
        >
          {message}
        </Text>
      </VStack>
    </VStack>
  );
};
