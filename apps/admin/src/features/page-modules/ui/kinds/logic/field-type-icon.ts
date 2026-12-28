import type { FieldDefinition } from "@analemma/contract";
import type { IconName } from "@analemma/ui/primitives/graphics";

/** フィールドの型ごとの、種類のカードに出すアイコン。 */
export const FIELD_TYPE_ICONS = {
  text: "type",
  longText: "text-align-start",
  number: "hash",
  boolean: "square-check",
  date: "calendar",
  url: "link-2",
  image: "image",
  articleCollection: "newspaper",
  select: "square-chevron-down",
  group: "layers",
  repeat: "list",
} as const satisfies Record<FieldDefinition["type"], IconName>;
