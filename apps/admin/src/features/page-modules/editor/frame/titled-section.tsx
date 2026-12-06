import type { ReactNode } from "react";

import { Stack } from "@analemma/ui/layout";

import { PageHeader } from "@/components/page-header/ui/page-header";

/** 見出しと中身に渡す値。 */
type TitledSectionProps = {
  /** 画面の名前。 */
  title: string;
  /** 画面の補足。 */
  description?: string | undefined;
  /** 見出しに置く操作。 */
  actions?: ReactNode;
  /** 見出しの下に置く中身。 */
  children: ReactNode;
};

/** 画面の見出しと、その下の中身。 */
export const TitledSection = ({
  title,
  description,
  actions,
  children,
}: TitledSectionProps): ReactNode => (
  <Stack gap={8}>
    <PageHeader actions={actions} description={description} title={title} />
    {children}
  </Stack>
);
