import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import { HStack, VStack } from "@analemma/ui/layout";
import { Icon, type IconName } from "@analemma/ui/primitives/graphics/icon";
import { Text } from "@analemma/ui/typography";

const NAMES: readonly IconName[] = [
  "arrow-down",
  "arrow-left-right",
  "arrow-right",
  "arrow-up",
  "check",
  "chevron-down",
  "chevron-up",
  "chevron-left",
  "chevrons-up-down",
  "chevron-right",
  "circle-alert",
  "circle-check",
  "cloud-alert",
  "cloud-upload",
  "eye",
  "eye-off",
  "file-text",
  "funnel",
  "funnel-x",
  "globe",
  "grip-vertical",
  "house",
  "image",
  "image-off",
  "key-round",
  "languages",
  "layers",
  "list",
  "shield-check",
  "log-out",
  "menu",
  "minus",
  "monitor",
  "moon",
  "newspaper",
  "plus",
  "sun",
  "pencil",
  "pin",
  "pin-off",
  "trash-2",
  "x",
  "cloud-check",
  "file-code-corner",
  "file-pen-line",
  "move-horizontal",
  "text-wrap",
  "undo-2",
  "redo-2",
  "heading",
  "bold",
  "italic",
  "strikethrough",
  "text-quote",
  "list-ordered",
  "list-checks",
  "link-2",
  "table-2",
  "code",
  "square-code",
];

const meta = {
  title: "primitives/Icon",
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const All: Story = {
  /** 管理画面で使うアイコンの見本。 */
  render: () => (
    <VStack gap={2}>
      {NAMES.map((name) => (
        <HStack key={name}>
          <Icon name={name} />
          <Text>{name}</Text>
        </HStack>
      ))}
    </VStack>
  ),
};

const SIZES = ["xs", "sm", "md", "lg", "xl"] as const;

export const Sizes: Story = {
  /** 大きさごとに、線の太さと文字との釣り合いを見比べる。 */
  render: () => (
    <VStack gap={3}>
      {SIZES.map((size) => (
        <HStack align="center" gap={2} key={size}>
          <Icon name="cloud-alert" size={size} />
          <Icon name="file-text" size={size} />
          <Icon name="key-round" size={size} />
          <Icon name="check" size={size} />
          <Text>{size}</Text>
        </HStack>
      ))}
    </VStack>
  ),
};

const pixels = (length: string): number => Number(length.replace(/px$/v, ""));

export const Bold: Story = {
  name: "Bold (1.5px)",
  /** CSS を適用したときの各サイズの線幅を確かめる。 */
  play: async ({ canvasElement }) => {
    const icons = canvasElement.querySelectorAll("svg");
    const rem = pixels(getComputedStyle(document.documentElement).fontSize);

    await expect(icons).toHaveLength(SIZES.length * 2);
    await Promise.all(
      Array.from(icons, (svg) => {
        const width = svg.getBoundingClientRect().width;
        const stroke = pixels(getComputedStyle(svg).strokeWidth);
        const drawn = (stroke * width) / svg.viewBox.baseVal.width;

        return expect(drawn).toBeCloseTo((1.5 * rem) / 16);
      }),
    );
  },
  /** 線幅が 1.5px の見本。 */
  render: () => (
    <VStack gap={3}>
      {SIZES.map((size) => (
        <HStack align="center" gap={2} key={size}>
          <Icon name="layers" size={size} weight="bold" />
          <Icon name="list" size={size} weight="bold" />
          <Text>{size}</Text>
        </HStack>
      ))}
    </VStack>
  ),
};
