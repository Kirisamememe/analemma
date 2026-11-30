import type { Meta, StoryObj } from "@storybook/react-vite";

import type { ImageUpload } from "@/features/images/upload/logic/image-uploads";
import { UploadImageStatus } from "@/features/images/upload/selected-image/upload-image-status";

const image = {
  id: 1,
  file: new File(["image"], "morning-lake.jpg"),
  status: "waiting",
} satisfies ImageUpload;

const meta = {
  title: "features/images/UploadImageStatus",
  component: UploadImageStatus,
  args: {
    upload: image,
    retry: () => {},
    restore: () => {},
    imageHref: (id) => `/images/${id}`,
  },
} satisfies Meta<typeof UploadImageStatus>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Waiting: Story = {};

export const Sending: Story = {
  args: { upload: { ...image, status: "sending" } },
};

export const Uploaded: Story = {
  args: {
    upload: {
      ...image,
      status: "added",
      imageId: "014627ab-cbae-4e41-ae26-048237da5a65",
    },
  },
};

export const TooLarge: Story = {
  args: { upload: { ...image, status: "too-large" } },
};

export const Unsupported: Story = {
  args: { upload: { ...image, status: "unsupported" } },
};

export const Failed: Story = {
  args: { upload: { ...image, status: "failed" } },
};

export const Retrying: Story = {
  args: { upload: { ...image, status: "sending", retried: true } },
};

export const Converting: Story = {
  args: {
    upload: {
      ...image,
      status: "converting",
      imageId: "014627ab-cbae-4e41-ae26-048237da5a65",
    },
  },
};

export const Unreadable: Story = {
  args: {
    upload: {
      ...image,
      status: "unreadable",
      imageId: "014627ab-cbae-4e41-ae26-048237da5a65",
    },
  },
};

export const Interrupted: Story = {
  args: {
    upload: {
      ...image,
      status: "interrupted",
      imageId: "014627ab-cbae-4e41-ae26-048237da5a65",
    },
  },
};
