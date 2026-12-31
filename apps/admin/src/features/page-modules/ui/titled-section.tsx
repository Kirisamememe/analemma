import type { ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";

import { BarHeading } from "@/components/shell/ui/page-bar/bar-heading";

/** 見出しと中身に渡す値。 */
type Props = {
  /** 画面の名前。 */
  title: string;
  /** 画面の補足。 */
  description?: string | undefined;
  /** 見出しの下に置く中身。 */
  children: ReactNode;
};

/** 上部のバーのある画面の見出しと、その下の中身。 */
export const TitledSection = ({
  title,
  description,
  children,
}: Props): ReactNode => (
  <VStack gap={8}>
    <BarHeading description={description} title={title} />
    {children}
  </VStack>
);
