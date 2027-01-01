import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { HStack, VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Text } from "@analemma/ui/typography";

import {
  ComparisonCell,
  ComparisonRow,
  ComparisonTable,
} from "../../../../comparison-table";

const TONES = [
  { tone: "primary", label: "保存する", use: "画面で最も重要な操作" },
  { tone: "secondary", label: "保存する", use: "ふつうの操作" },
  { tone: "muted", label: "保存する", use: "開いている間の切り替えボタン" },
  { tone: "quiet", label: "保存する", use: "背景の無いテキストボタン" },
  { tone: "danger", label: "削除", use: "削除など、元に戻せない操作" },
  { tone: "accent", label: "旅", use: "選んでいるタグのチップ" },
] as const;

const SIZES = ["md", "sm"] as const;

const meta = {
  title: "primitives/Button",
  component: Button,
  args: {
    children: "保存する",
    isDisabled: false,
    isPending: false,
    onPress: fn<() => void>(),
    pendingLabel: "処理中",
    rounded: "control",
    shrink: false,
    size: "md",
    tone: "secondary",
  },
  argTypes: {
    className: { control: false },
    form: { control: false },
    ref: { control: false },
  },
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Tones: Story = {
  /** 見た目を、大きさと使う所と並べる見本。 */
  render: () => (
    <ComparisonTable
      groups={[
        { label: "大きさ", columns: SIZES },
        { label: "説明", columns: ["使う所"] },
      ]}
    >
      {TONES.map(({ tone, label, use }) => (
        <ComparisonRow key={tone} name={tone} note={use}>
          {SIZES.map((size) => (
            <ComparisonCell key={size}>
              <Button size={size} tone={tone}>
                {label}
              </Button>
            </ComparisonCell>
          ))}
        </ComparisonRow>
      ))}
    </ComparisonTable>
  ),
};

export const Contents: Story = {
  /** 文字・アイコン・その両方の余白を、大きさごとに見比べる見本。 */
  render: () => (
    <ComparisonTable groups={[{ label: "大きさ", columns: SIZES }]}>
      <ComparisonRow name="文字">
        {SIZES.map((size) => (
          <ComparisonCell key={size}>
            <Button size={size}>保存する</Button>
          </ComparisonCell>
        ))}
      </ComparisonRow>
      <ComparisonRow name="アイコンと文字">
        {SIZES.map((size) => (
          <ComparisonCell key={size}>
            <Button icon="plus" size={size}>
              追加する
            </Button>
          </ComparisonCell>
        ))}
      </ComparisonRow>
      <ComparisonRow name="アイコンだけ">
        {SIZES.map((size) => (
          <ComparisonCell key={size}>
            <Button aria-label="追加" icon="plus" size={size} />
          </ComparisonCell>
        ))}
      </ComparisonRow>
      <ComparisonRow name="アイコンだけ(太い線)">
        {SIZES.map((size) => (
          <ComparisonCell key={size}>
            <Button
              aria-label="追加"
              icon="plus"
              iconWeight="bold"
              size={size}
            />
          </ComparisonCell>
        ))}
      </ComparisonRow>
    </ComparisonTable>
  ),
};

export const States: Story = {
  /** 通常・Pending・Disabled を、見た目と中身ごとに見比べる見本。 */
  render: () => (
    <ComparisonTable
      groups={[
        { label: "文字", columns: ["通常", "Pending", "Disabled"] },
        { label: "アイコンと文字", columns: ["通常", "Pending"] },
        { label: "アイコンだけ", columns: ["通常", "Pending"] },
      ]}
    >
      {TONES.map(({ tone, label }) => (
        <ComparisonRow key={tone} name={tone}>
          <ComparisonCell>
            <Button tone={tone}>{label}</Button>
          </ComparisonCell>
          <ComparisonCell>
            <Button isPending pendingLabel="処理中" tone={tone}>
              {label}
            </Button>
          </ComparisonCell>
          <ComparisonCell>
            <Button isDisabled tone={tone}>
              {label}
            </Button>
          </ComparisonCell>
          <ComparisonCell>
            <Button icon="plus" tone={tone}>
              追加する
            </Button>
          </ComparisonCell>
          <ComparisonCell>
            <Button icon="plus" isPending pendingLabel="処理中" tone={tone}>
              追加する
            </Button>
          </ComparisonCell>
          <ComparisonCell>
            <Button aria-label="追加" icon="plus" tone={tone} />
          </ComparisonCell>
          <ComparisonCell>
            <Button
              aria-label="追加"
              icon="plus"
              isPending
              pendingLabel="処理中"
              tone={tone}
            />
          </ComparisonCell>
        </ComparisonRow>
      ))}
    </ComparisonTable>
  ),
};

export const Corners: Story = {
  /** 角の丸みを、使う所と並べる見本。 */
  render: () => (
    <ComparisonTable
      groups={[{ label: "角の丸み", columns: ["見本", "使う所"] }]}
    >
      <ComparisonRow name="control(8px)" note="ふつうの置き方">
        <ComparisonCell>
          <Button size="sm">保存する</Button>
        </ComparisonCell>
      </ComparisonRow>
      <ComparisonRow name="xs(4px)" note="角の丸い面の内側に置くとき">
        <ComparisonCell>
          <Button rounded="xs" size="sm">
            保存する
          </Button>
        </ComparisonCell>
      </ComparisonRow>
      <ComparisonRow name="full" note="タグ・閉じる・前後へ送る">
        <ComparisonCell>
          <Button rounded="full" size="sm">
            写真
          </Button>
        </ComparisonCell>
      </ComparisonRow>
    </ComparisonTable>
  ),
};

const LONG_LABEL =
  "枠の幅より長い文言。既定のボタンは折り返して高さを伸ばし、縮めるボタンは1行のまま、枠に収まらない分を省略する";

export const LongLabel: Story = {
  parameters: { stage: "fill" },
  /** 長い文言を、折り返すボタンと、縮めて省略するボタンで見比べる見本。 */
  render: () => (
    <VStack gap={3}>
      <Text tone="muted" variant="caption">
        既定: 折り返す
      </Text>
      <Button>{LONG_LABEL}</Button>
      <Text tone="muted" variant="caption">
        shrink: 縮めて省略する
      </Text>
      <HStack wrap={false}>
        <Button shrink size="sm">
          <Text as="span" truncate variant="label">
            {LONG_LABEL}
          </Text>
        </Button>
      </HStack>
    </VStack>
  ),
};
