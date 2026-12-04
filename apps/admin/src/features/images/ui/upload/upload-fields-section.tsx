import type { ReactNode } from "react";

type Props = {
  /** 選択した画像の入力欄。 */
  children: ReactNode;
};

/** 画像追加のプレビューと入力欄を区切り、入力欄を縦に並べる。 */
export const UploadFieldsSection = ({ children }: Props): ReactNode => (
  <div className="flex flex-col gap-3 separator-t pt-4">{children}</div>
);
