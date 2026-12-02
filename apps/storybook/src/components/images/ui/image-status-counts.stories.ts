import type { Meta, StoryObj } from "@storybook/react-vite";

import { ImageStatusCounts } from "@/components/images/ui/image-status-counts";

const meta = {
  title: "components/images/ImageStatusCounts",
  component: ImageStatusCounts,
  args: {
    entries: [
      { status: "published", count: 25 },
      { status: "unpublished", count: 2 },
      { status: "processing", count: 1 },
      { status: "failed", count: 1 },
    ],
  },
} satisfies Meta<typeof ImageStatusCounts>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AllStatuses: Story = {};

export const PublishedOnly: Story = {
  args: { entries: [{ status: "published", count: 5 }] },
};

export const Loading: Story = { args: { loading: true } };
