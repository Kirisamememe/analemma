import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";

import { TagRailError } from "@/components/list-filters/ui/tag-rail/tag-rail-error";

const RETRY_MILLISECONDS = 1500;

/** `FailingRetry` に渡す値。 */
type FailingRetryProps = {
  /** 何を読み込めなかったかを伝える文。 */
  title: string;
};

/** もう一度試すと、しばらくかけて取り直した後に、また失敗する一行。 */
const FailingRetry = ({ title }: FailingRetryProps): ReactNode => {
  const [isRetrying, setIsRetrying] = useState(false);

  return (
    <TagRailError
      isRetrying={isRetrying}
      title={title}
      onRetry={() => {
        setIsRetrying(true);
        setTimeout(() => {
          setIsRetrying(false);
        }, RETRY_MILLISECONDS);
      }}
    />
  );
};

const meta = {
  title: "components/list-filters/TagRailError",
  component: TagRailError,
  args: {
    title: "タグを読み込めませんでした",
    isRetrying: false,
    /** 押しても何もしない。 */
    onRetry: () => undefined,
  },
  parameters: { stage: "fill" },
} satisfies Meta<typeof TagRailError>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Failed: Story = {};

export const Retrying: Story = { args: { isRetrying: true } };

export const FailedAgain: Story = {
  /** もう一度試すと、1.5秒かけて取り直した後に、まだ読み込めないことを伝える。 */
  render: ({ title }) => <FailingRetry title={title} />,
};
