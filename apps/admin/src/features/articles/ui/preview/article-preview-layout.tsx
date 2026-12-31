import type { ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";
import { ScrollView } from "@analemma/ui/primitives/navigation";

/** プレビューの並びに渡す値。 */
type Props = {
  /** スクロールする領域の名前。 */
  label: string;
  /** 先頭に出す知らせ。 */
  notice?: ReactNode;
  /** slug と概要を確かめる欄。 */
  details: ReactNode;
  /** 日時とタグの行。 */
  meta: ReactNode;
  /** カバー(無ければ出さない)。 */
  cover: ReactNode;
  /** 本文。 */
  children: ReactNode;
};

/** 記事を読む幅で、slug と概要の欄・日時とタグ・カバー・本文の順に縦に並べる。 */
export const ArticlePreviewLayout = ({
  label,
  notice,
  details,
  meta,
  cover,
  children,
}: Props): ReactNode => (
  <ScrollView
    className="grow"
    label={label}
    orientation="vertical"
    scrollbar="overlay"
  >
    <VStack className="mx-auto w-full max-w-xl p-4 @sm:px-0 @sm:py-8" gap={6}>
      {notice}
      {details}
      <VStack gap={4}>
        {meta}
        {cover}
      </VStack>
      {children}
    </VStack>
  </ScrollView>
);
