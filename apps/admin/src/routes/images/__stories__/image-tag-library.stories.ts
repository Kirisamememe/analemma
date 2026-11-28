import type { Meta, StoryObj } from "@storybook/react-vite";

import { AppPreview } from "@/testing/app-preview";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { taggedLibrary } from "@/testing/fake-routes/samples/tagged-images";

const meta = {
  title: "screens/ImageTagLibrary",
  component: AppPreview,
  args: {
    path: "/images",
    createRoutes: () => createImageRoutes(taggedLibrary).routes,
  },
  argTypes: {
    path: { control: false },
    createRoutes: { control: false },
  },
  parameters: { layout: "fullscreen", contentLang: null, stage: null },
} satisfies Meta<typeof AppPreview>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Library: Story = {};
export const Management: Story = { args: { path: "/images/tags" } };
