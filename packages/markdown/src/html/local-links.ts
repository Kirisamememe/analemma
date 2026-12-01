import type { Element, Nodes, Properties } from "hast";

import { CLOBBER_PREFIX } from "./clean-html";

const anchorsIn = (node: Nodes): string[] => {
  const inner =
    "children" in node
      ? node.children.flatMap((child) => anchorsIn(child))
      : [];

  if (node.type !== "element") {
    return inner;
  }

  const own = [node.properties.id, node.properties.name].flatMap((value) =>
    typeof value === "string" ? [value] : [],
  );

  return [...own, ...inner];
};

const decoded = (fragment: string): string => {
  try {
    return decodeURIComponent(fragment);
  } catch {
    return fragment;
  }
};

/** 本文の中の、リンクの行き先になれる id と name を集める。 */
export const collectAnchors = (roots: readonly Nodes[]): ReadonlySet<string> =>
  new Set(roots.flatMap((root) => anchorsIn(root)));

/** 本文の中の id か name を指すリンクの行き先を、前に文字列が付いた後の名前に合わせる。 */
export const linkToAnchor = (
  { properties, tagName }: Element,
  anchors: ReadonlySet<string>,
): Properties => {
  const { href } = properties;

  if (tagName !== "a" || typeof href !== "string" || !href.startsWith("#")) {
    return properties;
  }

  const fragment = href.slice(1);

  return anchors.has(`${CLOBBER_PREFIX}${fragment}`) ||
    anchors.has(`${CLOBBER_PREFIX}${decoded(fragment)}`)
    ? { ...properties, href: `#${CLOBBER_PREFIX}${fragment}` }
    : properties;
};
