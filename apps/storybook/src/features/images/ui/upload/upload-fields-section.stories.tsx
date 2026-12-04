import type { Meta, StoryObj } from "@storybook/react-vite";

import { TextArea, TextField } from "@analemma/ui/primitives/form-fields";

import { UploadFieldsSection } from "@/features/images/ui/upload/upload-fields-section";

const meta = {
  title: "features/images/UploadFieldsSection",
  component: UploadFieldsSection,
  parameters: { stage: "fill" },
  args: {
    children: (
      <>
        <TextField name="title" label="タイトル" defaultValue="朝の海" />
        <TextArea name="description" label="説明" />
      </>
    ),
  },
} satisfies Meta<typeof UploadFieldsSection>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Fields: Story = {};
