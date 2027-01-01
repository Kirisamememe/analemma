import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";

import { ErrorState } from "@/components/states/ui/error-state";

const RETRY_MILLISECONDS = 1500;

/** `FailingRetry` に渡す値。 */
type FailingRetryProps = {
  /** 何を読み込めなかったかを伝える見出し。 */
  title: string;
  /** 見出しのレベル。 */
  level: 1 | 2 | 3;
  /** 置く場所。 */
  layout: "inline" | "screen" | "embedded";
};

/** もう一度試すと、しばらくかけて取り直した後に、また失敗する欄。 */
const FailingRetry = ({
  title,
  level,
  layout,
}: FailingRetryProps): ReactNode => {
  const [isRetrying, setIsRetrying] = useState(false);

  return (
    <ErrorState
      isRetrying={isRetrying}
      layout={layout}
      level={level}
      onRetry={() => {
        setIsRetrying(true);
        setTimeout(() => {
          setIsRetrying(false);
        }, RETRY_MILLISECONDS);
      }}
      title={title}
    />
  );
};

const meta = {
  title: "components/states/ErrorState",
  component: ErrorState,
  args: {
    title: "トークンを読み込めませんでした",
    level: 3,
    layout: "inline",
    isRetrying: false,
    /** 押しても何もしない。 */
    onRetry: () => undefined,
  },
  parameters: { stage: "fill" },
} satisfies Meta<typeof ErrorState>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Inline: Story = {};

export const Screen: Story = {
  args: {
    title: "ページモジュールを読み込めませんでした",
    level: 2,
    layout: "screen",
  },
};

export const Embedded: Story = {
  args: {
    title: "画像を読み込めませんでした",
    level: 3,
    layout: "embedded",
  },
};

export const Retrying: Story = { args: { isRetrying: true } };

export const FailedAgain: Story = {
  /** もう一度試すと、1.5秒かけて取り直した後に、まだ読み込めないことを伝える。 */
  render: ({ title, level, layout }) => (
    <FailingRetry layout={layout} level={level} title={title} />
  ),
};
