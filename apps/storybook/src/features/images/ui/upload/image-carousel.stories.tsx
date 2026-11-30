import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ComponentProps, useState } from "react";

import { ImageCarousel } from "@/features/images/ui/upload/image-carousel";
import { TransferProgress } from "@/features/images/ui/upload/transfer-progress";
import { type SampleImageName, sampleImage } from "@/testing/sample-images";

const names: readonly SampleImageName[] = [
  "dusk-ridge",
  "morning-lake",
  "sea-mist",
  "snow-path",
  "dunes",
];

const images = names.map((name, id) => ({
  id,
  name: `${name}.webp`,
  source: sampleImage(name)[0].url,
}));

const meta = {
  title: "features/images/ImageCarousel",
  component: ImageCarousel,
  args: {
    images,
    selectedId: 0,
    label: "編集する画像",
    previous: "前の画像",
    next: "次の画像",
    missing: "プレビューなし",
    position: (current, total) => `${String(current)} / ${String(total)}`,
    onSelect: () => {},
  },
  parameters: { layout: "fullscreen", stage: null },
} satisfies Meta<typeof ImageCarousel>;

export default meta;

type Story = StoryObj<typeof meta>;

/** 画像を選び直せるカルーセルの見本。 */
const CarouselStory = (args: ComponentProps<typeof ImageCarousel>) => {
  const [selected, select] = useState(args.selectedId);
  return (
    <ImageCarousel
      images={args.images}
      label={args.label}
      previous={args.previous}
      next={args.next}
      missing={args.missing}
      position={args.position}
      onSelect={select}
      selectedId={selected}
    />
  );
};

export const Images: Story = { render: CarouselStory };

export const Transferring: Story = {
  render: CarouselStory,
  args: {
    images: images.map(({ id, name, source }, index) => ({
      id,
      name,
      source,
      overlay: index < 2 && (
        <TransferProgress label={name} percent={index === 0 ? 64 : 28} />
      ),
    })),
  },
};
