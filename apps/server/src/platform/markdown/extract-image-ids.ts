import { imageIds } from "@analemma/directives";

/** 本文の Markdown から、画像の directive が指す ID を集める。 */
export const extractImageIds = (body: string): string[] => imageIds(body);
