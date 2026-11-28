import { imageTagSummary } from "@analemma/contract";

import type { MessageKey } from "@/i18n/use-translate";

/** タグ名の書式と、ほかのタグとの重複を確かめる。 */
export const checkTagName = (
  name: string,
  otherNames: ReadonlySet<string>,
): MessageKey | undefined => {
  const parsed = imageTagSummary.shape.name.safeParse(name);

  if (!parsed.success) return "tagManager.invalidName";

  return otherNames.has(parsed.data) ? "tagManager.duplicate" : undefined;
};
