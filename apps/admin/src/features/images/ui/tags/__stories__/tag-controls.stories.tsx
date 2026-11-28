import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { LibraryBand } from "../library-band";
import { LibraryChoices } from "../library-choices";
import { TagChoice } from "../tag-choice";
import { TagRail } from "../tag-rail";
import { TagSuggestion } from "../tag-suggestion";

const meta = { title: "features/images/TagControls" } satisfies Meta;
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
            options={[
              {
                value: "any",
                label: "いずれかを含む",
                shortLabel: "いずれか",
                count: 12,
                countDescription: "12枚",
              },
              {
                value: "all",
                label: "すべて含む",
                shortLabel: "すべて",
                count: 3,
                countDescription: "3枚",
              },
            ]}
          />
        </LibraryBand>
      </LibraryBand>
    );
  },
};
