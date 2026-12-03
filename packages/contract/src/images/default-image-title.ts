import { IMAGE_TITLE_MAX_LENGTH, imageTitle } from "./image-values";

const truncate = (text: string, max: number): string => {
  if (text.length <= max) return text;

  let result = "";

  for (const char of text) {
    if (result.length + char.length > max) break;

    result += char;
  }

  return result.trim();
};

/** ファイル名から既定の画像タイトルを作る。 */
export const defaultImageTitle = (fileName: string): string | null => {
  const base = fileName.slice(
    Math.max(fileName.lastIndexOf("/"), fileName.lastIndexOf("\\")) + 1,
  );

  const dot = base.lastIndexOf(".");
  const stem = dot >= 0 ? base.slice(0, dot) : base;

  const cleaned = stem
    .replaceAll(/\p{Cc}/gv, "")
    .toWellFormed()
    .trim();

  const parsed = imageTitle.safeParse(
    truncate(cleaned, IMAGE_TITLE_MAX_LENGTH),
  );

  return parsed.success ? parsed.data : null;
};
