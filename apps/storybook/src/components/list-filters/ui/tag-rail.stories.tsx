import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { CountBadge } from "@analemma/ui/primitives/graphics";

import { FilterBand } from "@/components/list-filters/ui/filter-band";
import { ListChoices } from "@/components/list-filters/ui/list-choices";
import { ListConditions } from "@/components/list-filters/ui/list-conditions";
import { TagChoice } from "@/components/list-filters/ui/tag-choice";
import { TagRail } from "@/components/list-filters/ui/tag-rail";
import { TagSuggestion } from "@/components/tags/ui/tag-suggestion";

const meta = { title: "components/list-filters/TagRail" } satisfies Meta;
export default meta;

export const Filter: StoryObj = {
  /** 選択中のタグと条件を切り替える見本。 */
  render: function Filter() {
    const [selected, setSelected] = useState(false);
    const [match, setMatch] = useState<"any" | "all">("any");

    return (
      <FilterBand>
        <TagRail
          title="タグで絞り込み"
          moreLabel="その他のタグ"
          expandLabel="タグをすべて表示"
          collapseLabel="タグを折りたたむ"
          chips={[
            <TagChoice
              key="notes"
              name="手記"
              pinned
              count={8}
              description="8枚"
              selected={false}
              onChange={() => {}}
            />,
            <TagChoice
              key="sea"
              name="海"
              count={12}
              description="12枚"
              selected={selected}
              onChange={() => {
                setSelected(!selected);
              }}
            />,
          ]}
          options={
            <TagSuggestion
              id="sea"
              name="海"
              detail="12枚"
              selected={selected}
              onPick={() => {
                setSelected(!selected);
              }}
            />
          }
        />
        <ListConditions
          order={null}
          filters={
            <ListChoices
              label="タグの絞り込み条件"
              variant="match"
              value={match}
              onChange={setMatch}
              renderCount={(value, id) => {
                const count = value === "any" ? 12 : 3;
                return (
                  <CountBadge
                    compact
                    count={count}
                    id={id}
                    description={`${count}枚`}
                  />
                );
              }}
              options={[
                {
                  value: "any",
                  label: "いずれかを含む",
                  shortLabel: "いずれか",
                },
                {
                  value: "all",
                  label: "すべて含む",
                  shortLabel: "すべて",
                },
              ]}
            />
          }
        />
      </FilterBand>
    );
  },
};
