import type { Meta, StoryObj } from "@storybook/react-vite";

import { Text } from "@analemma/ui/layout/text";
import { Button } from "@analemma/ui/primitives/button";

import { ActionList } from "@/components/action-list/ui/action-list";
import { ActionListRow } from "@/components/action-list/ui/action-list-row";

const rows = (framed = false) =>
  ["MacBook Air", "iPhone"].map((name) => (
    <li key={name}>
      <ActionListRow framed={framed}>
        <Text>{name}</Text>
        <Button>名前を変更</Button>
      </ActionListRow>
    </li>
  ));

const meta = {
  title: "components/action-list/ActionList",
  component: ActionList,
  args: { children: rows() },
  parameters: { stage: "fill" },
} satisfies Meta<typeof ActionList>;

export default meta;
export const Default: StoryObj<typeof meta> = {};

export const Framed: StoryObj<typeof meta> = {
  args: { card: true, children: rows(true) },
};
