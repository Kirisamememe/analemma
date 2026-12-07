import type { Meta, StoryObj } from "@storybook/react-vite";

import { ImageRows } from "@/components/images/ui/image-rows";
import { ImageRowsPlaceholder } from "@/components/images/ui/image-rows-placeholder";
import { ImageTile } from "@/components/images/ui/image-tile";
import { AppShell } from "@/components/shell/ui/app-shell";
import { sampleImage } from "@/testing/sample-images";

const meta = {
  title: "components/images/ImageRows",
  component: ImageRows,
  args: { label: "画像", children: null },
  decorators: [
    (Story) => (
      <AppShell>
        <Story />
      </AppShell>
    ),
  ],
  parameters: { layout: "padded", stage: null },
} satisfies Meta<typeof ImageRows>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Tiles: Story = {
  args: {
    children: (
      <>
        <ImageTile
          date="2025/05/01"
          href="/"
          images={sampleImage("dusk-ridge")}
          missing="表示用の画像がまだありません"
          tagNames={["山", "夕景"]}
          title="夕暮れの稜線"
          untitled="無題"
        />
        <ImageTile
          alt="朝もやの中で山を映す湖"
          href="/"
          images={sampleImage("morning-lake")}
          missing="表示用の画像がまだありません"
          title={null}
          untitled="無題"
        />
        <ImageTile
          badge={{ label: "非公開" }}
          date="2024/04/02"
          href="/"
          images={sampleImage("blossom")}
          missing="表示用の画像がまだありません"
          title="Sakura at Kiyosumi-shirakawa, early morning"
          untitled="無題"
        />
        <ImageTile
          href="/"
          images={sampleImage("sea-mist")}
          missing="表示用の画像がまだありません"
          title="海霧のパノラマ"
          untitled="無題"
        />
        <ImageTile
          href="/"
          images={[]}
          missing="表示用の画像がまだありません"
          title="変換を待っている画像"
          untitled="無題"
        />
      </>
    ),
  },
};

export const Placeholder: Story = {
  /** 読み込む間の、画像の形の灰色の枠。 */
  render: () => <ImageRowsPlaceholder label="画像を読み込んでいます。" />,
};

export const UnpublishedPortrait: Story = {
  args: {
    children: (
      <ImageTile
        badge={{ label: "非公開" }}
        href="/"
        images={sampleImage("snow-path")}
        missing="表示用の画像がまだありません"
        title="雪の参道"
        untitled="無題"
      />
    ),
  },
};

export const Converting: Story = {
  args: {
    children: (
      <ImageTile
        badge={{ label: "変換中", tone: "info" }}
        href="/"
        images={[]}
        isPending
        missing="表示用の画像を作っています"
        title={null}
        untitled="無題"
      />
    ),
  },
};

export const ConversionFailed: Story = {
  args: {
    children: (
      <ImageTile
        badge={{ label: "変換失敗", tone: "danger" }}
        href="/"
        images={[]}
        missing="読み取れませんでした"
        title={null}
        untitled="無題"
      />
    ),
  },
};
