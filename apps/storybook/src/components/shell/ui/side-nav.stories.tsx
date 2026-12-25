import type { Meta, StoryObj } from "@storybook/react-vite";

import { VStack } from "@analemma/ui/layout";
import { Text } from "@analemma/ui/typography";

import { PageHeader } from "@/components/page-header/ui/page-header";
import { AppShell } from "@/components/shell/ui/app-shell";
import { NavButton } from "@/components/shell/ui/nav/nav-button";
import { NavSelect } from "@/components/shell/ui/nav/nav-select";
import { PageContainer } from "@/components/shell/ui/page-container";
import { SideNav } from "@/components/shell/ui/side-nav";

const meta = {
  title: "components/shell/SideNav",
  component: SideNav,
  args: {
    appName: "Stilus",
    label: "メイン",
    drawerLabel: "ナビ",
    drawerOpenLabel: "ナビを開く",
    drawerCloseLabel: "ナビを閉じる",
    groups: [
      {
        items: [
          {
            href: "/",
            icon: "house",
            label: "ダッシュボード",
            isCurrent: false,
          },
        ],
      },
      {
        heading: "システム",
        items: [
          {
            href: "/security",
            icon: "shield-check",
            label: "セキュリティ",
            isCurrent: true,
          },
        ],
      },
    ],
    footer: (
      <>
        <NavSelect
          icon="languages"
          label="言語"
          onChange={() => {}}
          options={[
            { value: "en", label: "English", lang: "en" },
            { value: "ja", label: "日本語", lang: "ja" },
            { value: "zh-Hans", label: "简体中文", lang: "zh-Hans" },
          ]}
          value="ja"
        />
        <NavSelect
          icon="monitor"
          label="配色"
          onChange={() => {}}
          options={[
            { value: "system", label: "自動", icon: "monitor" },
            { value: "light", label: "ライト", icon: "sun" },
            { value: "dark", label: "ダーク", icon: "moon" },
          ]}
          value="system"
        />
        <NavButton icon="log-out">ログアウト</NavButton>
      </>
    ),
  },
  parameters: { layout: "fullscreen", stage: null },
  decorators: [
    (Story) => (
      <AppShell nav={<Story />}>
        <PageContainer width="page">
          <VStack>
            <PageHeader title="セキュリティ" />
            <Text>ログインに使うパスキーとセッションを管理します。</Text>
          </VStack>
        </PageContainer>
      </AppShell>
    ),
  ],
} satisfies Meta<typeof SideNav>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
