import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { resolveImageFieldState } from "@/features/page-modules/editor/logic/resolve-image-field-state";
import {
  ImageFieldPanel,
  type ImageFieldState,
} from "@/features/page-modules/ui/image-field-panel";
import type { AdminImage } from "@/queries/image-query";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { SAMPLE_IMAGES } from "@/testing/sample-images";

const images = createImageRoutes(SAMPLE_IMAGES).images();
const [image] = images;
const unpublished = images.find(({ status }) => status !== "published");

const fromImage = (target: AdminImage | undefined): ImageFieldState =>
  target === undefined
    ? { _tag: "Missing" }
    : resolveImageFieldState(target.id, {
        _tag: "Loaded",
        data: { _tag: "Succeeded", data: target },
      });

const meta = {
  title: "features/page-modules/ImageFieldPanel",
  component: ImageFieldPanel,
  parameters: { stage: "fill" },
  args: {
    label: "表紙",
    target: "表紙",
    state: { _tag: "Empty" },
    required: false,
    errorId: "cover-error",
    onChoose: fn<() => void>(),
    onRemove: fn<() => void>(),
  },
} satisfies Meta<typeof ImageFieldPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const Selected: Story = { args: { state: fromImage(image) } };
export const Missing: Story = { args: { state: { _tag: "Missing" } } };

export const MissingRequired: Story = {
  args: { state: { _tag: "Missing" }, required: true },
};

export const NoDeliveryImage: Story = {
  args: {
    state: fromImage(image && { ...image, deliveryImages: [] }),
  },
};

export const Unpublished: Story = {
  args: { state: fromImage(unpublished) },
};

const unconverted = image && { ...image, deliveryImages: [] };

export const Converting: Story = {
  args: {
    state: fromImage(unconverted && { ...unconverted, status: "processing" }),
  },
};

export const Unreadable: Story = {
  args: {
    state: fromImage(unconverted && { ...unconverted, status: "unreadable" }),
  },
};

export const Interrupted: Story = {
  args: {
    state: fromImage(unconverted && { ...unconverted, status: "interrupted" }),
  },
};

const panorama = images.find(({ title }) => title === "海霧のパノラマ");

export const Panorama: Story = {
  args: {
    state: fromImage(
      panorama && {
        ...panorama,
        title: "岬の展望台から眺める、朝の海霧に包まれた海岸線と遠くの島々",
        status: "unpublished",
      },
    ),
  },
};
