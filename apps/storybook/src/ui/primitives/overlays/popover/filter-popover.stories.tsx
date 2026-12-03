import type { Meta, StoryObj } from "@storybook/react-vite";

import { CheckboxList } from "@analemma/ui/primitives/form-fields/choices/checkbox-list";
import { RadioList } from "@analemma/ui/primitives/form-fields/choices/radio-list";
import {
  FilterPopover,
  PopoverAction,
  PopoverSection,
} from "@analemma/ui/primitives/overlays";

const meta = {
  title: "primitives/FilterPopover",
  component: FilterPopover,
  args: {
    label: "絞り込みの条件",
    activeLabel: "絞り込み中",
    summary: [
      { id: "published", label: "公開中", detail: "4", active: true },
      { id: "unpublished", label: "非公開", detail: "1" },
      { id: "match", label: "いずれかのタグを含む" },
    ],
    children: (
      <>
        <PopoverSection heading="状態">
          <CheckboxList
            label="状態"
            options={[
              { value: "published", label: "公開中", detail: "4件" },
              { value: "unpublished", label: "非公開", detail: "1件" },
            ]}
            value={["published"]}
            onChange={() => {}}
          />
        </PopoverSection>
        <PopoverSection heading="タグの絞り込み条件" separated>
          <RadioList
            label="タグの絞り込み条件"
            options={[
              { value: "any", label: "いずれかを含む", detail: "5件" },
              { value: "all", label: "すべて含む", detail: "2件" },
            ]}
            value="any"
            onChange={() => {}}
          />
        </PopoverSection>
        <PopoverSection separated>
          <PopoverAction icon="funnel-x" onPress={() => {}}>
            絞り込みを解除
          </PopoverAction>
        </PopoverSection>
      </>
    ),
  },
} satisfies Meta<typeof FilterPopover>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

export const Open: Story = { args: { defaultOpen: true } };

export const DisabledAction: Story = {
  args: {
    defaultOpen: true,
    summary: [
      { id: "published", label: "公開中", detail: "4" },
      { id: "unpublished", label: "非公開", detail: "1" },
    ],
    children: (
      <>
        <PopoverSection heading="状態">
          <CheckboxList
            label="状態"
            options={[
              { value: "published", label: "公開中", detail: "4件" },
              { value: "unpublished", label: "非公開", detail: "1件" },
            ]}
            value={[]}
            onChange={() => {}}
          />
        </PopoverSection>
        <PopoverSection separated>
          <PopoverAction icon="funnel-x" isDisabled onPress={() => {}}>
            絞り込みを解除
          </PopoverAction>
        </PopoverSection>
      </>
    ),
  },
};
