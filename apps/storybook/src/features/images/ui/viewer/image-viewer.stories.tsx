import type { Meta, StoryObj } from "@storybook/react-vite";

import { Icon } from "@analemma/ui/primitives/graphics";
import { Link } from "@analemma/ui/primitives/navigation";
import { Text } from "@analemma/ui/typography";

import { ImageViewer } from "@/features/images/ui/viewer/image-viewer";
import { ViewerActionButton } from "@/features/images/ui/viewer/viewer-action-button";
import { ViewerActions } from "@/features/images/ui/viewer/viewer-actions";
import { ViewerFrame } from "@/features/images/ui/viewer/viewer-frame";
import { ViewerLoading } from "@/features/images/ui/viewer/viewer-loading";
import { sampleImage } from "@/testing/sample-images";

const back = (
  <Text variant="caption">
    <Link href="/" variant="back">
      一覧へ
    </Link>
  </Text>
);

type ViewerStoryContext = {
  /** 待機中の操作ボタンを表示する設定。 */
  parameters: {
    /** 次の画像を待っているか。 */
    waitingForNext?: boolean;
  };
};

const meta = {
  title: "features/images/ImageViewer",
  component: ImageViewer,
  decorators: [
    (Story, { parameters }: ViewerStoryContext) => (
      <ViewerFrame
        back={back}
        actions={
          <ViewerActions disabled={parameters.waitingForNext === true}>
            <ViewerActionButton>
              <Icon name="pencil" />
              編集
            </ViewerActionButton>
            <ViewerActionButton>非公開にする</ViewerActionButton>
            <ViewerActionButton aria-label="画像を削除" icon="trash-2" />
          </ViewerActions>
        }
      >
        <Story />
      </ViewerFrame>
    ),
  ],
  args: {
    images: sampleImage("dusk-ridge"),
    alt: "夕日の残る空の下に、山並みが二重に重なる",
    missing: "表示用の画像がまだありません",
    previous: { href: "/", label: "前の画像" },
    next: { href: "/", label: "次の画像" },
    onSwipe: () => undefined,
    children: <Text>FUJIFILM X-T5 · f/8</Text>,
  },
  parameters: { layout: "fullscreen", stage: null },
} satisfies Meta<typeof ImageViewer>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Landscape: Story = {};

export const Portrait: Story = {
  args: {
    alt: "朝もやの中で山を映す湖",
    images: sampleImage("morning-lake"),
    previous: undefined,
  },
};

export const FailedImage: Story = {
  args: {
    images: [{ width: 640, height: 427, url: "/media/samples/missing.avif" }],
  },
};

export const NoDeliveryImage: Story = {
  args: { images: [], next: undefined },
};

export const Loading: Story = {
  /** 画像の代わりに、読み込んでいることを出す骨組み。 */
  render: () => <ViewerLoading label="読み込んでいます" />,
};

export const WaitingForNext: Story = {
  args: { waiting: "画像を読み込んでいます。" },
  parameters: { waitingForNext: true },
};

export const Converting: Story = {
  args: {
    images: [],
    isPending: true,
    missing: "表示用の画像を作っています",
  },
};

export const ConversionFailed: Story = {
  args: {
    images: [],
    missing:
      "画像を読み取れませんでした。ファイルが壊れているか、対応していない形式です。削除して、別のファイルを追加してください。",
  },
};
