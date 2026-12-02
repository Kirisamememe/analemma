import type { Meta, StoryObj } from "@storybook/react-vite";

import { Text } from "@analemma/ui/layout/text";
import { Button } from "@analemma/ui/primitives/button";
import { ActionList } from "@analemma/ui/primitives/collections/action-list";
import { ActionListRow } from "@analemma/ui/primitives/collections/action-list-row";

const rows = (card: boolean, framed = false) =>
  ["MacBook Air", "iPhone"].map((name) => (
    <li key={name}>
      <ActionListRow card={card} framed={framed}>
        <Text>{name}</Text>
        <Button>名前を変更</Button>
      </ActionListRow>
    </li>
  ));

const meta = {
  title: "primitives/ActionList",
  component: ActionList,
  args: { children: rows(false) },
  parameters: { stage: "fill" },
} satisfies Meta<typeof ActionList>;

export default meta;
export const Default: StoryObj<typeof meta> = {};

export const Card: StoryObj<typeof meta> = { args: { children: rows(true) } };

export const Framed: StoryObj<typeof meta> = {
  args: { card: true, children: rows(false, true) },
};
