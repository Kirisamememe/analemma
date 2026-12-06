import type { ReactNode } from "react";

import { Stack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";

import { PageTransition } from "./page-transition";

/** 画面の骨組みに渡す値。 */
type AppShellProps = {
  /** 画面のナビ。 */
  nav?: ReactNode;
  /** 画面を見分ける値。 */
  pageKey?: string | undefined;
  /** 画面の中身。 */
  children: ReactNode;
};

/** 画面の地と、ナビと本文の並べ方と、中身の上下の余白と、中身が出る動きを持つ骨組み。 */
export const AppShell = ({
  nav,
  pageKey,
  children,
}: AppShellProps): ReactNode => {
  const content = <PageTransition pageKey={pageKey}>{children}</PageTransition>;

  if (nav === undefined || nav === null || nav === false) {
    return (
      <div className="min-h-dvh bg-canvas text-fg">
        <div className="contents">
          <main className="@container relative py-8">{content}</main>
        </div>
      </div>
    );
  }

  return (
    <Stack className="min-h-dvh bg-surface-sunken text-fg md:flex-row" gap={0}>
      {nav}
      <Stack className="min-w-0 grow md:p-2 md:pl-0" gap={0}>
        <main
          className={merge(
            "@container relative grow bg-surface px-2 py-8",
            "md:rounded-surface md:px-4 md:shadow-control md:edge-outer",
          )}
        >
          {content}
        </main>
      </Stack>
    </Stack>
  );
};
