import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { TagSearchField } from "@/features/images/tags/tag-search-field";

const meta = {
  title: "features/images/TagSearchField",
  parameters: { contentLang: null },
} satisfies Meta;

export default meta;

export const Default: StoryObj = {
  /** タグ名を入力できる検索欄。 */
  render: function Search() {
    const [query, setQuery] = useState("");

    return <TagSearchField value={query} onChange={setQuery} />;
  },
};
