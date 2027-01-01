import type { ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";
import { LoadingStatus } from "@analemma/ui/patterns";
import { Skeleton } from "@analemma/ui/primitives/graphics";
import { VisuallyHidden } from "@analemma/ui/primitives/visually-hidden";
import { Heading } from "@analemma/ui/typography";

import { EditorLayout } from "./editor-layout";

const LINES = [0, 1, 2] as const;

/** 作成と編集の画面の読み込み中の欄に渡す値。 */
type Props = {
  /** 画面の名前。 */
  title: string;
  /** 読み込んでいることを伝える文言。 */
  label: string;
};

/** 見出し・情報の欄・フォームの形をなぞる、作成と編集の画面の読み込み中の欄。 */
export const EditorLoading = ({ title, label }: Props): ReactNode => (
  <div className="loading-state-animation">
    <VisuallyHidden>
      <Heading level={1}>{title}</Heading>
    </VisuallyHidden>
    <LoadingStatus label={label} />
    <EditorLayout
      heading={<Skeleton shape="control-sm" width="lg" />}
      panel={
        <VStack as="span" className="py-8" gap={4}>
          {LINES.map((index) => (
            <Skeleton key={index} shape="text" width="full" />
          ))}
        </VStack>
      }
    >
      <VStack as="span" gap={6}>
        {LINES.map((index) => (
          <VStack as="span" gap={1.5} key={index}>
            <Skeleton shape="text" width="sm" />
            <Skeleton shape="control" width="full" />
          </VStack>
        ))}
      </VStack>
    </EditorLayout>
  </div>
);
