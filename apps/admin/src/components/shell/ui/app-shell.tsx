import { Fragment, type ReactElement, type ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";

import { ContentContainer } from "./content-container";
import { PageTransition } from "./page-transition";

/** ナビのある画面だけに渡す値。 */
type WithNav = {
  /** 画面のナビ。 */
  nav: ReactElement;
  /** 中身を画面の高さに収め、余白を持たせないか(中身が自分でスクロールする編集の画面)。 */
  fill?: boolean;
  /** 余白を持たせず、中身を端まで置くか(上部のバーのある画面)。 */
  flush?: boolean;
};

/** ナビの無い画面で、渡せない値。 */
type WithoutNav = { [Key in keyof WithNav]?: never };

/** 画面のレイアウトに渡す値。 */
type Props = {
  /** 画面を見分ける値。 */
  pageKey?: string | undefined;
  /** 画面の中身。 */
  children: ReactNode;
} & (WithNav | WithoutNav);

/** 画面の背景と、ナビと本文の並べ方と、中身の上下の余白と、中身が出る動きを持つレイアウト。 */
export const AppShell = ({
  nav,
  pageKey,
  fill = false,
  flush = false,
  children,
}: Props): ReactNode => {
  const content = flush ? (
    <Fragment key={pageKey}>{children}</Fragment> // 上部のバーのある画面は、読み込みを終えてから、バーの下の中身を自分で動かす
  ) : (
    <PageTransition pageKey={pageKey} fill={fill}>
      {children}
    </PageTransition>
  );

  if (nav === undefined) {
    return (
      <div className="min-h-dvh bg-canvas text-fg">
        <ContentContainer as="main" className="relative py-8">
          {content}
        </ContentContainer>
      </div>
    );
  }

  return (
    <VStack
      className={merge(
        "min-h-dvh bg-canvas text-fg sm:flex-row",
        fill && "h-dvh",
      )}
      gap={0}
    >
      {nav}
      <ContentContainer
        as="main"
        className={merge(
          "relative grow",
          fill && "min-h-0 overflow-clip",
          flush && "isolate", // 中にある上部のバーを、ナビの縁より下に重ねる
          !fill && !flush && "px-2 py-8 sm:px-4",
        )}
      >
        {content}
      </ContentContainer>
    </VStack>
  );
};
