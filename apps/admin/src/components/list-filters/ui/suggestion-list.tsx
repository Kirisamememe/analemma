import type { ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { ScrollView } from "@analemma/ui/primitives/navigation";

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
  const searchable = search !== undefined;

  return (
    <>
      {searchable && <div className="shrink-0 px-4 pt-3 pb-2">{search}</div>}
      <ScrollView
        orientation="vertical"
        scrollbar="overlay"
        inset="horizontal"
        label={label}
        maxHeight={256}
      >
        <VStack className={merge(searchable ? "pb-3" : "py-3")} gap={0}>
          {children}
        </VStack>
      </ScrollView>
    </>
  );
};
