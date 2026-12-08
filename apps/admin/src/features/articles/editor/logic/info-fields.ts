import type { FieldsSource } from "@/features/articles/editor/create-body-mount";
import type { ArticleFields } from "@/features/articles/logic/article-content";

/** 記事情報の欄のうち、フォームで入れる項目。 */
export type InfoFormValues = Pick<ArticleFields, "title" | "slug" | "summary">;

/** まだフォームの欄が無く、開いたときの値をそのまま送る項目。 */
export type HeldFields = Omit<ArticleFields, keyof InfoFormValues>;

/** 付け外しの操作が読み書きする、記事情報のフォーム。 */
export type InfoForm = {
  /** 今の欄の値を読む。 */
  readonly values: () => InfoFormValues;
  /** タイトルの欄を書き換える。 */
  readonly setTitle: (title: string) => void;
};

/** 付け外しの操作に渡す記事情報の欄と、タイトルの欄に打った文字を本文へ写す操作。 */
export type InfoFields = FieldsSource & {
  /** タイトルの欄に打った文字を、本文の H1 に写す。 */
  readonly inputTitle: (
    title: string,
    writeHeading: (title: string) => void,
  ) => void;
};

/** フォームの欄と、まだ欄の無い項目から、記事情報の欄を作る。 */
export const createInfoFields = (
  form: InfoForm,
  held: HeldFields,
): InfoFields => {
  let isCopyingHeading = false;

  return {
    read: () => ({ ...held, ...form.values() }),
    writeTitle: (title) => {
      isCopyingHeading = true;

      try {
        form.setTitle(title);
      } finally {
        isCopyingHeading = false;
      }
    },
    inputTitle: (title, writeHeading) => {
      if (!isCopyingHeading) writeHeading(title); // 本文から写した文字を、本文に書き戻さない
    },
  };
};
