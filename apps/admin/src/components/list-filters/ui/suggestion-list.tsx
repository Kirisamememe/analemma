import type { ReactNode } from "react";

import { ScrollView } from "@analemma/ui/primitives/navigation";
import { tv } from "@analemma/ui/tv";

const suggestionList = tv({
  slots: {
    searchBox: "shrink-0 px-4 pt-3 pb-2",
    list: "flex flex-col",
  },
  variants: {
    searchable: { true: { list: "pb-3" }, false: { list: "py-3" } },
  },
});

type Props = {
  /** 候補の上に置く検索欄。 */
  search?: ReactNode;
  /** 候補をスクロールする欄の名前(読み上げ)。 */
  label: string;
  /** 候補の行。 */
  children: ReactNode;
};

/** タグの候補の Popover の中に、検索欄と、スクロールする候補の行を並べる。 */
export const SuggestionList = ({
  search,
  label,
  children,
}: Props): ReactNode => {
  const { searchBox, list } = suggestionList({
    searchable: search !== undefined,
  });

  return (
    <>
      {search !== undefined && <div className={searchBox()}>{search}</div>}
      <ScrollView
        orientation="vertical"
        scrollbar="overlay"
        inset="horizontal"
        label={label}
        maxHeight={256}
      >
        <div className={list()}>{children}</div>
      </ScrollView>
    </>
  );
};
