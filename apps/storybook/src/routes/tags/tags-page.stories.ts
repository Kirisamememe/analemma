import type { Meta, StoryObj } from "@storybook/react-vite";

import { AppPreview } from "@/testing/app-preview";
import type { FakeRoutes } from "@/testing/create-fake-api";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { createTagRoutes } from "@/testing/fake-routes/create-tag-routes";
import { failedReply, pendingReply } from "@/testing/fake-routes/fake-replies";
import { taggedLibrary } from "@/testing/fake-routes/images/tagged-images";
import { sampleTag } from "@/testing/fake-routes/tags/sample-tag";
import { sampleImageLibrary, sampleImage } from "@/testing/sample-images";

const withSampleTags = (): FakeRoutes => {
  const mountain = sampleTag("山");
  const water = sampleTag("水辺");
  const street = sampleTag("街角");
  const diary = sampleTag("手記");
  const unused = sampleTag("プリント候補");
  const tags = [mountain, water, street, diary, unused];

  const library = createImageRoutes({
    tags,
    images: [
      { tags: [mountain], deliveryImages: sampleImage("dusk-ridge") },
      { tags: [mountain, water], deliveryImages: sampleImage("morning-lake") },
      { tags: [street], deliveryImages: sampleImage("forest-station") },
    ],
  });

  return {
    ...library.routes,
    ...createTagRoutes({
      tags,
      pinned: [mountain.id, water.id],
      uses: {
        images: () =>
          library.images().map((image) => image.tags.map(({ id }) => id)),
        articles: () => [[mountain.id, diary.id], [diary.id], [diary.id]],
        pageModules: () => [[mountain.id]],
      },
    }).routes,
  };
};

const withSinglePinned = (): FakeRoutes => {
  const mountain = sampleTag("山");
  const water = sampleTag("水辺");
  const unused = sampleTag("プリント候補");

  return createImageRoutes({
    tags: [mountain, water, unused],
    pinned: [mountain.id],
    images: [
      { tags: [mountain], deliveryImages: sampleImage("dusk-ridge") },
      { tags: [water], deliveryImages: sampleImage("morning-lake") },
    ],
  }).routes;
};

const withOnlyRegular = (): FakeRoutes => {
  const mountain = sampleTag("山");
  const water = sampleTag("水辺");
  const unused = sampleTag("プリント候補");

  return createImageRoutes({
    tags: [mountain, water, unused],
    images: [
      { tags: [mountain], deliveryImages: sampleImage("dusk-ridge") },
      { tags: [mountain, water], deliveryImages: sampleImage("morning-lake") },
    ],
  }).routes;
};

const withOnlyPinned = (): FakeRoutes => {
  const mountain = sampleTag("山");
  const water = sampleTag("水辺");

  return createImageRoutes({
    tags: [mountain, water],
    pinned: [mountain.id, water.id],
    images: [
      { tags: [mountain], deliveryImages: sampleImage("dusk-ridge") },
      { tags: [water], deliveryImages: sampleImage("morning-lake") },
    ],
  }).routes;
};

const meta = {
  title: "screens/Tags",
  component: AppPreview,
  args: { path: "/tags", createRoutes: withSampleTags },
  argTypes: { path: { control: false }, createRoutes: { control: false } },
  parameters: { layout: "fullscreen", contentLang: null, stage: null },
} satisfies Meta<typeof AppPreview>;

export default meta;

type Story = StoryObj<typeof meta>;

const withServer = (createRoutes: () => FakeRoutes): Story => ({
  args: { createRoutes },
});

export const Manage: Story = {};

export const ManyTags = withServer(
  () =>
    createImageRoutes({
      ...taggedLibrary,
      pinned: taggedLibrary.tags.slice(0, 3).map(({ id }) => id),
    }).routes,
);

export const SinglePinned = withServer(withSinglePinned);

export const OnlyRegular = withServer(withOnlyRegular);

export const OnlyPinned = withServer(withOnlyPinned);

/** 固定タグの「解除」を押すと、固定を解除できないことを Dialog で知らせる。 */
export const UnpinBlocked = withServer(() => ({
  ...withOnlyPinned(),
  "admin/tags/unpin": () => ({ error: "TAG_IN_USE" }),
}));

export const FromImages: Story = {
  args: {
    path: "/images",
    /** タグ管理へ移る前の画像2枚とタグ候補を返す server。 */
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
  "admin/tags/list": () => pendingReply(),
}));

export const LoadFailed = withServer(() => ({
  ...withSampleTags(),
  "admin/tags/list": failedReply,
}));
