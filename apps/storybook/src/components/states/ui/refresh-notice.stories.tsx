import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { ContentContainer } from "@/components/shell/ui/content-container";
import { RefreshNotice } from "@/components/states/ui/refresh-notice";

/** 本文の幅に合わせて、ボタンの文字を出し分けさせる。 */
const inContent: Decorator = (Story) => (
  <ContentContainer>
    <Story />
  </ContentContainer>
);

const NARROW = { layout: "centered", stage: "fill" };

const meta = {
  title: "components/states/RefreshNotice",
  component: RefreshNotice,
  args: {
    isRetrying: false,
    onRetry: fn<() => void>(),
    onRestoreFocus: fn<() => void>(),
  },
  parameters: { layout: "padded", contentLang: null, stage: null },
} satisfies Meta<typeof RefreshNotice>;

export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { decorators: [inContent] };

export const Retrying: Story = {
  args: { isRetrying: true },
  decorators: [inContent],
};

/** 本文の幅の外(Popover の中など)に置いた知らせ。 */
export const IconOnly: Story = { parameters: NARROW };

export const IconOnlyRetrying: Story = {
  args: { isRetrying: true },
  parameters: NARROW,
};
