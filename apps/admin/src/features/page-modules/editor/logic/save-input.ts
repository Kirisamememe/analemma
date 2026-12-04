import {
  type EditorBase,
  type EditorValues,
  toPageModuleContent,
} from "./flat-content";

/** フォームの値から、保存で送る slug・タイトル・中身を作る。 */
export const toSaveInput = (base: EditorBase, values: EditorValues) => ({
  slug: values.slug,
  title: values.title,
  content: toPageModuleContent(base, values),
});

/** 保存で送る内容を比べるための文字列を作る。 */
export const toSaveSnapshot = (
  base: EditorBase,
  values: EditorValues,
): string => JSON.stringify(toSaveInput(base, values));

/** 比べるスナップショットと今の値。 */
type Comparison = {
  /** 開いたときか、最後に保存できたときのスナップショット。 */
  readonly saved: string;
  /** 今の値。 */
  readonly current: EditorValues;
};

/** 保存したときと今の値とで、保存で送る slug・タイトル・中身が違うか。 */
export const hasUnsavedChanges = (
  base: EditorBase,
  { saved, current }: Comparison,
): boolean => saved !== toSaveSnapshot(base, current);
