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
