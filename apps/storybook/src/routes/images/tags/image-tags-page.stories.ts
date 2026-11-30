import type { Meta, StoryObj } from "@storybook/react-vite";

import { AppPreview } from "@/testing/app-preview";
import type { FakeRoutes } from "@/testing/create-fake-api";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { failedReply, pendingReply } from "@/testing/fake-routes/fake-replies";
import { sampleImageLibrary, samplePhoto } from "@/testing/sample-photos";

const withSampleTags = (): FakeRoutes => {
  const mountain = { id: crypto.randomUUID(), name: "山" };
  const water = { id: crypto.randomUUID(), name: "水辺" };
  const unused = { id: crypto.randomUUID(), name: "プリント候補" };

  return createImageRoutes({
    tags: [mountain, water, unused],
    images: [
      { tags: [mountain], deliveryImages: samplePhoto("dusk-ridge") },
      { tags: [mountain, water], deliveryImages: samplePhoto("morning-lake") },
    ],
  }).routes;
};

const meta = {
  title: "screens/ImageTags",
  component: AppPreview,
  args: { path: "/images/tags", createRoutes: withSampleTags },
  argTypes: { path: { control: false }, createRoutes: { control: false } },
  parameters: { layout: "fullscreen", contentLang: null, stage: null },
} satisfies Meta<typeof AppPreview>;

export default meta;

type Story = StoryObj<typeof meta>;

const withServer = (createRoutes: () => FakeRoutes): Story => ({
  args: { createRoutes },
});

export const Manage: Story = {};

export const FromImages: Story = {
  args: {
    path: "/images",
    /** タグ管理へ移る前の写真2枚とタグ候補を返す server。 */
    createRoutes: () =>
      createImageRoutes({
        ...sampleImageLibrary,
        images: sampleImageLibrary.images.slice(0, 2),
      }).routes,
  },
};

export const Empty = withServer(() => createImageRoutes().routes);

export const Loading = withServer(() => ({
  ...withSampleTags(),
  "admin/imageTags/list": () => pendingReply(),
}));

export const LoadFailed = withServer(() => ({
  ...withSampleTags(),
  "admin/imageTags/list": failedReply,
}));
