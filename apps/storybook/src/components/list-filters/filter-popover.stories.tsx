import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";

import { FilterPopover } from "@/components/list-filters/filter-popover";
import { ListConditions } from "@/components/list-filters/ui/list-conditions";
import { ListOrder } from "@/components/list-filters/ui/list-order";

type Kind = "articles" | "images";

type Tagged = "none" | "one" | "many";

type Args = {
  /** 記事の一覧か、画像の一覧か。 */
  kind: Kind;
  /** 最初からチェックしておく状態。 */
  initialSelected: readonly string[];
  /** 選んでいるタグの数(無し・1つ・2つ以上)。 */
  tagged: Tagged;
  /** 最初から Popover を開いておくか。 */
  defaultOpen: boolean;
};

const LISTS = {
  articles: {
    statuses: [
      { status: "published", label: "公開中", count: 4 },
      { status: "unpublished", label: "非公開", count: 1 },
    ],
    unit: "件",
    matchCounts: { any: 5, all: 2 },
    orders: [
      { value: "written", label: "執筆順" },
      { value: "published", label: "公開順" },
    ],
  },
  images: {
    statuses: [
      { status: "published", label: "公開中", count: 113 },
      { status: "unpublished", label: "非公開", count: 14 },
      { status: "processing", label: "変換中", count: 1 },
      { status: "failed", label: "変換失敗", count: 0 },
    ],
    unit: "枚",
    matchCounts: { any: 94, all: 7 },
    orders: [
      { value: "taken", label: "撮影日時順" },
      { value: "uploaded", label: "アップロード順" },
    ],
  },
} as const;

/** 一覧の絞り込みバーを、選んだ値を持って描く。 */
const Conditions = ({
  kind,
  initialSelected,
  tagged: initialTagged,
  defaultOpen,
}: Args): ReactNode => {
  const list = LISTS[kind];
  const [selected, setSelected] = useState<string[]>([...initialSelected]);
  const [match, setMatch] = useState<"any" | "all">("any");
  const [order, setOrder] = useState<string>(list.orders[0].value);
  const [tagged, setTagged] = useState(initialTagged);

  const tags =
    tagged === "many"
      ? { match, onMatch: setMatch, counts: list.matchCounts }
      : undefined;

  const filtered = tagged !== "none" || selected.length > 0;

  const clear = () => {
    setSelected([]);
    setMatch("any");
    setTagged("none");
  };

  return (
    <ListConditions
      filters={
        <FilterPopover
          statuses={list.statuses}
          selection={{ selected, onSelect: setSelected }}
          countLabel={(count) => `${count}${list.unit}`}
          tags={tags}
          filtered={filtered}
          onClear={clear}
          defaultOpen={defaultOpen}
        />
      }
      order={
        <ListOrder
          label="並べ替え"
          options={list.orders}
          value={order}
          onChange={setOrder}
        />
      }
    />
  );
};

const meta = {
  title: "components/list-filters/FilterPopover",
  parameters: { stage: "fill" },
  args: {
    kind: "articles",
    initialSelected: [],
    tagged: "none",
    defaultOpen: false,
  },
  argTypes: {
    kind: { control: "inline-radio", options: ["articles", "images"] },
    tagged: { control: "inline-radio", options: ["none", "one", "many"] },
  },
  render: ({ kind, initialSelected, tagged, defaultOpen }: Args) => (
    <Conditions
      key={`${kind}-${initialSelected.join(",")}-${tagged}-${String(defaultOpen)}`}
      defaultOpen={defaultOpen}
      initialSelected={initialSelected}
      kind={kind}
      tagged={tagged}
    />
  ),
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Articles: Story = {};

export const ArticlesOpen: Story = { args: { defaultOpen: true } };

export const ArticlesFiltered: Story = {
  args: { initialSelected: ["published"], defaultOpen: true },
};

export const ArticlesWithTags: Story = {
  args: { tagged: "many", defaultOpen: true },
};

export const Images: Story = { args: { kind: "images" } };

export const ImagesWithTags: Story = {
  args: {
    kind: "images",
    initialSelected: ["unpublished"],
    tagged: "many",
    defaultOpen: true,
  },
};

export const SelectedEmptyStatus: Story = {
  args: { kind: "images", initialSelected: ["failed"], defaultOpen: true },
};
