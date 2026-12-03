import type { ReactNode } from "react";

import { Text } from "@analemma/ui/layout";
import { Icon, Spinner } from "@analemma/ui/primitives/graphics";
import { tv } from "@analemma/ui/tv";

const notice = tv({
  slots: {
    root: "flex max-w-full min-w-0 flex-col items-center gap-3",
    mark: [
      "flex size-control items-center justify-center",
      "rounded-full bg-surface-muted text-fg-muted",
    ],
    text: "flex max-w-full min-w-0 flex-col items-center gap-1",
  },
})();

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
    <div className={notice.root()}>
      <span className={notice.mark()}>
        {isPending ? <Spinner /> : <Icon name="image-off" size="lg" />}
      </span>
      <div className={notice.text()}>
        {caption}
        <Text
          variant={hasCaption ? "caption" : "label"}
          tone={hasCaption ? "muted" : "default"}
        >
          {message}
        </Text>
      </div>
    </div>
  );
};
