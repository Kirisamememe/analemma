import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef, useState } from "react";

import {
  type TagSelection,
  toggleTag,
} from "@/components/list-filters/logic/tag-selection";
import { TagFilter } from "@/components/list-filters/tag-filter";

const TAGS = [
  { id: "notes", name: "手記", pinned: true, count: 14 },
  { id: "essays", name: "随筆", pinned: true, count: 6 },
  { id: "sea", name: "海", pinned: false, count: 12 },
  { id: "winter", name: "冬", pinned: false, count: 5 },
] as const;

const meta = { title: "components/list-filters/TagFilter" } satisfies Meta;
export default meta;

export const Default: StoryObj = {
  /** 固定タグと普通のタグを並べて絞り込む見本。 */
  render: function Default() {
    const [selected, setSelected] = useState<TagSelection>(["notes"]);
    const allRef = useRef<HTMLButtonElement>(null);

    return (
      <TagFilter
        allRef={allRef}
        countLabel={(count) => `${String(count)}件`}
        selected={selected}
        tags={TAGS}
        total={28}
        untagged={3}
        onClear={() => {
          setSelected(undefined);
        }}
        onPick={(condition) => {
          setSelected((current) => {
            const next = toggleTag(current, condition);

            return Array.isArray(next) && next.length === 0 ? undefined : next;
          });
        }}
      />
    );
  },
};
