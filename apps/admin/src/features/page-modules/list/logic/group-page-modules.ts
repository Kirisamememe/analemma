type OfKind = {
  /** 種類の名前。 */
  readonly kind: string;
};

/** 2件以上ある種類の、ページモジュールのまとまり。 */
export type KindGroup<PageModule extends OfKind> = OfKind & {
  /** その種類のページモジュール(渡した順)。 */
  readonly pageModules: readonly PageModule[];
};

/** 一覧に並べる、ページモジュールの分け方。 */
export type PageModuleGroups<PageModule extends OfKind> = {
  /** 1件しか無い種類のページモジュール(渡した順)。 */
  readonly singles: readonly PageModule[];
  /** 2件以上ある種類のまとまり(最初の1件が出てくる順)。 */
  readonly kinds: readonly KindGroup<PageModule>[];
};

/** 1件しか無い種類をひとまとめにし、2件以上ある種類を種類ごとに分ける。 */
export const groupPageModules = <PageModule extends OfKind>(
  pageModules: readonly PageModule[],
): PageModuleGroups<PageModule> => {
  const groups = Array.from(
    Map.groupBy(pageModules, ({ kind }) => kind),
    ([kind, grouped]) => ({ kind, pageModules: grouped }),
  );

  return {
    singles: groups
      .filter((group) => group.pageModules.length === 1)
      .flatMap((group) => group.pageModules),
    kinds: groups.filter((group) => group.pageModules.length > 1),
  };
};
