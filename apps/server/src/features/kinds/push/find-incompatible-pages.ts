import type { ContentIssue, KindDefinition } from "@analemma/contract";

import { createContentCheck } from "@/features/kinds/check-content";
import type { KindPage } from "@/features/kinds/push/queries/list-kind-pages.query";

/** 新しい定義に合わないページモジュールと、その理由。 */
export type IncompatiblePage = {
  /** ページモジュールの種類の名前。 */
  readonly kind: string;
  /** ページモジュールの ID。 */
  readonly id: string;
  /** ページモジュールの slug。 */
  readonly slug: string;
  /** ページモジュールのタイトル。 */
  readonly title: string;
  /** 合わない理由。 */
  readonly issues: ContentIssue[];
};

/** 確かめるページモジュールと、送られた種類の定義。 */
export type CompatibilityCheck = {
  /** すでにあるページモジュール。 */
  readonly pages: readonly KindPage[];
  /** 送られた種類の定義。 */
  readonly definitions: readonly KindDefinition[];
};

/** すでにあるページモジュールのうち、送られた定義に合わないものを選ぶ。 */
export const findIncompatiblePages = ({
  definitions,
  pages,
}: CompatibilityCheck): IncompatiblePage[] => {
  const checkByKind = new Map(
    definitions.map(({ fields, name }) => [name, createContentCheck(fields)]),
  );

  return pages.flatMap((page) => {
    const check = checkByKind.get(page.kind);

    if (check === undefined) {
      return [];
    }

    const checked = check(page.content);

    return checked._tag === "Valid"
      ? []
      : [
          {
            kind: page.kind,
            id: page.id,
            slug: page.slug,
            title: page.title,
            issues: checked.issues,
          },
        ];
  });
};
