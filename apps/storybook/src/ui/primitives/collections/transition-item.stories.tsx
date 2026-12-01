import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";

import { Cluster, Heading, Stack, Text } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import {
  ActionList,
  ActionListRow,
  TransitionItem,
  useListTransition,
} from "@analemma/ui/primitives/collections";

type Entry = {
  /** 項目の ID。 */
  readonly id: string;
  /** 項目の名前。 */
  readonly label: string;
  /** 上の一覧にあるか。 */
  readonly pinned: boolean;
};

const INITIAL: readonly Entry[] = [
  { id: "a", label: "山", pinned: true },
  { id: "b", label: "水辺", pinned: false },
  { id: "c", label: "街角", pinned: false },
];

const SampleTransition = (): ReactNode => {
  const [entries, setEntries] = useState(INITIAL);
  const runTransition = useListTransition();

  const toggle = (id: string): void => {
    runTransition(() => {
      setEntries((previous) =>
        previous.map((entry) =>
          entry.id === id ? { ...entry, pinned: !entry.pinned } : entry,
        ),
      );
    });
  };

  const pinned = entries.filter((entry) => entry.pinned);
  const regular = entries.filter((entry) => !entry.pinned);

  return (
    <Stack gap={6}>
      <Stack gap={3}>
        <Heading level={2}>上の一覧</Heading>
        <ActionList>
          {pinned.map((entry) => (
            <TransitionItem as="li" key={entry.id} name={`sample-${entry.id}`}>
              <ActionListRow>
                <Text variant="label">{entry.label}</Text>
                <Cluster>
                  <Button
                    size="sm"
                    tone="quiet"
                    onPress={() => {
                      toggle(entry.id);
                    }}
                  >
                    下へ移す
                  </Button>
                </Cluster>
              </ActionListRow>
            </TransitionItem>
          ))}
        </ActionList>
      </Stack>
      <Stack gap={3}>
        <Heading level={2}>下の一覧</Heading>
        <ActionList>
          {regular.map((entry) => (
            <TransitionItem as="li" key={entry.id} name={`sample-${entry.id}`}>
              <ActionListRow>
                <Text variant="label">{entry.label}</Text>
                <Cluster>
                  <Button
                    size="sm"
                    tone="quiet"
                    onPress={() => {
                      toggle(entry.id);
                    }}
                  >
                    上へ移す
                  </Button>
                </Cluster>
              </ActionListRow>
            </TransitionItem>
          ))}
        </ActionList>
      </Stack>
    </Stack>
  );
};

const meta = {
  title: "primitives/TransitionItem",
  component: SampleTransition,
  parameters: { stage: "fill" },
} satisfies Meta<typeof SampleTransition>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
