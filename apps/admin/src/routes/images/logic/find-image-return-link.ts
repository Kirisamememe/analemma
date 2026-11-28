type Position = {
  /** 開いた画像のパス。 */
  href: string;
  /** 一覧で開いた画像の位置。 */
  index?: number;
};

/** 同じ画像か、元の表示位置に一番近い画像のリンクを選ぶ。 */
export const findImageReturnLink = <Link extends Record<"pathname", string>>(
  links: readonly Link[],
  { href, index = 0 }: Position,
): Link | undefined =>
  links.find((link) => link.pathname === href) ??
  links.at(Math.min(index, links.length - 1));
