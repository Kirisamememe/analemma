import type { Meta, StoryObj } from "@storybook/react-vite";

import { TagPrints } from "../tag-prints";
import { TagSuggestion } from "../tag-suggestion";

const meta = {
  title: "features/images/TagSuggestion",
  component: TagSuggestion,
  args: { name: "海", detail: "12枚", onPick: () => undefined },
} satisfies Meta<typeof TagSuggestion>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Selected: StoryObj<typeof meta> = { args: { selected: true } };

export const Thumbnails: StoryObj<typeof meta> = {
  /** 使用中の写真を2枚表示する見本。 */
  render: () => (
    <TagPrints
      sources={[
        "/media/samples/morning-lake.svg",
        "/media/samples/dusk-ridge.svg",
      ]}
    />
  ),
};
