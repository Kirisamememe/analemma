import type { ReactNode } from "react";

import { Skeleton } from "@analemma/ui/primitives/graphics";

import { LoadingState } from "@/components/states/ui/loading-state";

/** 編集画面の読み込み中の skeleton に渡す値。 */
type Props = {
  /** 読み込んでいることを伝える文言。 */
  label: string;
};

const LINES = [
  { key: "heading", width: "lg" },
  { key: "first", width: "full" },
  { key: "second", width: "md" },
  { key: "third", width: "full" },
  { key: "last", width: "sm" },
] as const;

/** 記事を読み込んでいる間、本文の見出しと段落の形で出す skeleton。 */
export const ArticleEditorLoading = ({ label }: Props): ReactNode => (
  <LoadingState label={label} layout="custom">
    {LINES.map(({ key, width }) => (
      <Skeleton key={key} shape="text" width={width} />
    ))}
  </LoadingState>
);
