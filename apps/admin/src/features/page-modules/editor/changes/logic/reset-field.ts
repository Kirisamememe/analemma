import type { EditorValues, FlatContent } from "../../logic/flat-content";
import type { ValuePair } from "./changes";

const CONTENT = "content.";

const replaceWithin = <Value>(
  path: string,
  { saved, current }: Record<"saved" | "current", Record<string, Value>>,
): Record<string, Value> => {
  const isWithin = ([key]: [string, Value]): boolean =>
    key === path || key.startsWith(path + "/");

  return Object.fromEntries([
    ...Object.entries(current).filter((entry) => !isWithin(entry)),
    ...Object.entries(saved).filter((entry) => isWithin(entry)),
  ]);
};

/** 中身の1つの場所を、その中の値と repeat の並びも含めて、保存した値に戻す。 */
export const resetContent = (
  name: string,
  { saved, current }: ValuePair,
): FlatContent => {
  const path = name.slice(CONTENT.length);

  return {
    content: replaceWithin(path, {
      saved: saved.content,
      current: current.content,
    }),
    items: replaceWithin(path, { saved: saved.items, current: current.items }),
  };
};

/** slug かタイトルの場所か。 */
export const isPageField = (
  name: string,
): name is Extract<keyof EditorValues, "slug" | "title"> =>
  name === "slug" || name === "title";
