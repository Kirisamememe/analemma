import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";

import { Cluster, VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Dialog } from "@analemma/ui/primitives/overlays";
import { FocusScope } from "@analemma/ui/primitives/overlays/focus-scope";
import { Text } from "@analemma/ui/typography";

const PASSKEYS = ["MacBook Air", "iPhone", "iPad"];

const PasskeyRows = (): ReactNode => {
  const [passkeys, setPasskeys] = useState(PASSKEYS);
  const [deleting, setDeleting] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  return (
    <FocusScope>
      <VStack gap={4}>
        <Cluster>
          <Button
            onPress={() => {
              setPasskeys(PASSKEYS);
            }}
          >
            元に戻す
          </Button>
        </Cluster>
        <VStack as="ul" gap={2}>
          {passkeys.map((name) => (
            <li key={name}>
              <Cluster align="center" gap={4} justify="between">
                <Text as="span">{name}</Text>
                <Button
                  onPress={() => {
                    setDeleting(name);
                    setIsOpen(true);
                  }}
                  size="sm"
                  tone="danger"
                >
                  削除
                </Button>
              </Cluster>
            </li>
          ))}
        </VStack>
        <Dialog
          isOpen={isOpen}
          onOpenChange={setIsOpen}
          title={`「${deleting}」を削除しますか?`}
        >
          <Text>
            削除すると、Dialog
            を開いたボタンも行と一緒に消えるので、この範囲の最初のボタンに focus
            を移します。
          </Text>
          <Cluster gap={2} justify="end">
            <Button
              onPress={() => {
                setIsOpen(false);
              }}
            >
              キャンセル
            </Button>
            <Button
              onPress={() => {
                setPasskeys((current) =>
                  current.filter((name) => name !== deleting),
                );
                setIsOpen(false);
              }}
              tone="danger"
            >
              削除
            </Button>
          </Cluster>
        </Dialog>
      </VStack>
    </FocusScope>
  );
};

const meta = {
  title: "primitives/FocusScope",
  component: PasskeyRows,
  parameters: { stage: "fill" },
} satisfies Meta<typeof PasskeyRows>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
