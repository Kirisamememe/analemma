import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "@analemma/ui/primitives/button";
import { TextField } from "@analemma/ui/primitives/form-fields";
import { Icon } from "@analemma/ui/primitives/graphics";

import { Branch } from "@/features/page-modules/ui/branch";
import { ContentGroup } from "@/features/page-modules/ui/content-group";
import { RepeatItemCard } from "@/features/page-modules/ui/repeat/repeat-item-card";
import { RepeatLimitNote } from "@/features/page-modules/ui/repeat/repeat-limit-note";

const actions = (label: string) => (
  <>
    <Button
      aria-label={`${label} を上へ`}
      icon="arrow-up"
      iconWeight="bold"
      isDisabled
      rounded="xs"
      size="sm"
      tone="quiet"
    />
    <Button
      aria-label={`${label} を下へ`}
      icon="arrow-down"
      iconWeight="bold"
      rounded="xs"
      size="sm"
      tone="quiet"
    />
    <Button
      aria-label={`${label} を削除`}
      icon="trash-2"
      iconWeight="bold"
      rounded="xs"
      size="sm"
      tone="quiet"
    />
  </>
);

const accounts = (error?: string, limit?: string) => (
  <ContentGroup kind="repeat" label="アカウント" error={undefined} inGroup>
    <Branch parent="repeat" target="item" isFirst>
      <RepeatItemCard
        label="アカウント 1"
        error={error}
        actions={actions("アカウント 1")}
      >
        <TextField name="service" label="サービス" defaultValue="日記" />
      </RepeatItemCard>
    </Branch>
    <Branch parent="repeat" target="add" isLast>
      <Button isDisabled={limit !== undefined} size="sm" tone="secondary">
        <Icon name="plus" weight="bold" />
        アカウントを追加
      </Button>
    </Branch>
    <RepeatLimitNote>{limit}</RepeatLimitNote>
  </ContentGroup>
);

const meta = {
  title: "features/page-modules/ContentGroup",
  component: ContentGroup,
  args: {
    kind: "group",
    label: "プロフィール",
    error: undefined,
    children: (
      <>
        <Branch parent="group" target="field">
          <TextField name="name" label="名前" defaultValue="Aoi" />
        </Branch>
        <Branch parent="group" target="heading">
          {accounts()}
        </Branch>
        <Branch parent="group" target="field" isLast>
          <TextField name="role" label="肩書き" defaultValue="写真を撮る人" />
        </Branch>
      </>
    ),
  },
  parameters: { layout: "padded", stage: null },
} satisfies Meta<typeof ContentGroup>;

export default meta;

type Story = StoryObj<typeof meta>;

export const HeadingInMiddle: Story = {};

export const HeadingLast: Story = {
  args: {
    children: (
      <>
        <Branch parent="group" target="field">
          <TextField name="name" label="名前" defaultValue="Aoi" />
        </Branch>
        <Branch parent="group" target="heading" isLast>
          {accounts()}
        </Branch>
      </>
    ),
  },
};

export const NestedGroup: Story = {
  args: {
    children: (
      <>
        <Branch parent="group" target="field">
          <TextField name="name" label="名前" defaultValue="Aoi" />
        </Branch>
        <Branch parent="group" target="heading" isLast>
          <ContentGroup kind="group" label="連絡先" error={undefined} inGroup>
            <Branch parent="group" target="field">
              <TextField
                name="site"
                label="サイト"
                defaultValue="https://example.com"
              />
            </Branch>
            <Branch parent="group" target="field" isLast>
              <TextField
                name="note"
                label="補足"
                defaultValue="返信はゆっくりです"
              />
            </Branch>
          </ContentGroup>
        </Branch>
      </>
    ),
  },
};

export const Invalid: Story = {
  args: {
    error: "値を確認してください。",
    children: (
      <>
        <Branch parent="group" target="field">
          <TextField name="name" label="名前" defaultValue="Aoi" />
        </Branch>
        <Branch parent="group" target="heading" isLast>
          {accounts("値を確認してください。")}
        </Branch>
      </>
    ),
  },
};

export const Full: Story = {
  args: {
    children: (
      <>
        <Branch parent="group" target="field">
          <TextField name="name" label="名前" defaultValue="Aoi" />
        </Branch>
        <Branch parent="group" target="heading" isLast>
          {accounts(undefined, "追加できるのは100件までです")}
        </Branch>
      </>
    ),
  },
};
