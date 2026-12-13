import type { Meta, StoryObj } from "@storybook/react-vite";
import { useId, useState } from "react";

import { VStack } from "@analemma/ui/layout";

import { ImageRadio } from "@/components/images/ui/image-radio";
import { ImageRows } from "@/components/images/ui/image-rows";
import { ImageSelectionStatus } from "@/components/images/ui/image-selection-status";
import { ImageTile } from "@/components/images/ui/image-tile";
import { sampleImage } from "@/testing/sample-images";

const images = [
  { name: "dusk-ridge", title: "夕暮れの稜線" },
  { name: "morning-lake", title: "朝の湖" },
] as const;

const Gallery = ({ disabled = false }) => {
  const group = useId();
  const [selected, setSelected] = useState("夕暮れの稜線");

  return (
    <VStack>
      <ImageRows label="画像を選ぶ">
        {images.map(({ name, title }) => (
          <ImageTile
            key={name}
            singleChoice
            images={sampleImage(name)}
            title={title}
            missing="表示用の画像がまだありません"
            untitled="無題"
            choice={
              <ImageRadio
                name={group}
                checked={selected === title}
                disabled={disabled}
                onChange={() => {
                  setSelected(title);
                }}
              />
            }
          />
        ))}
      </ImageRows>
      <ImageSelectionStatus label={selected} />
    </VStack>
  );
};

const meta = {
  title: "components/images/ImageRadio",
  component: ImageRadio,
  render: ({ disabled }) => <Gallery disabled={disabled} />,
  parameters: { layout: "padded" },
} satisfies Meta<typeof ImageRadio>;

export default meta;
type Story = StoryObj<typeof meta>;
export const SelectImage: Story = {};
export const Disabled: Story = { args: { disabled: true } };
