import type { Meta, StoryObj } from "@storybook/react-vite";

import { FilterBandSkeleton } from "@/components/list-filters/ui/filter-band-skeleton";

const meta = {
  title: "components/list-filters/FilterBandSkeleton",
  component: FilterBandSkeleton,
  parameters: { stage: "fill" },
} satisfies Meta<typeof FilterBandSkeleton>;

export default meta;

export const Default: StoryObj<typeof meta> = {};
