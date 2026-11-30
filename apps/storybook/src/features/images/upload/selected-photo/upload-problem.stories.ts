import type { Meta, StoryObj } from "@storybook/react-vite";

import { UploadProblem } from "@/features/images/upload/selected-photo/upload-problem";

const problem = {
  name: "morning-lake.jpg",
  message: "imageDetail.saveFailed",
  show: undefined,
} as const;

/** 見本では、画像を開かない。 */
const show = (): void => undefined;

const meta = {
  title: "features/images/UploadProblem",
  component: UploadProblem,
  parameters: { contentLang: null },
  args: { problem },
} satisfies Meta<typeof UploadProblem>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SelectedPhoto: Story = {};

export const AnotherPhoto: Story = {
  args: { problem: { ...problem, show } },
};
