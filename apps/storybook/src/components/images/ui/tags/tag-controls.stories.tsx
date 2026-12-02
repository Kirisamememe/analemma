import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { CountBadge } from "@analemma/ui/primitives/graphics";

import { LibraryBand } from "@/components/images/ui/tags/library-band";
import { LibraryChoices } from "@/components/images/ui/tags/library-choices";
import { TagChoice } from "@/components/images/ui/tags/tag-choice";
import { TagRail } from "@/components/images/ui/tags/tag-rail";
import { TagSuggestion } from "@/components/images/ui/tags/tag-suggestion";

const meta = { title: "components/images/TagControls" } satisfies Meta;
export default meta;

export const Filter: StoryObj = {
  /** 選択中のタグと条件を切り替える見本。 */
  render: function Filter() {
    const [selected, setSelected] = useState(false);
    const [match, setMatch] = useState<"any" | "all">("any");

    return (
      <LibraryBand variant="toolbar">
        <TagRail
          title="タグで絞り込み"
          moreLabel="その他のタグ"
          expandLabel="タグをすべて表示"
          collapseLabel="タグを折りたたむ"
          chips={[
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
        <LibraryBand variant="conditions">
          <LibraryChoices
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
        </LibraryBand>
      </LibraryBand>
    );
  },
};
