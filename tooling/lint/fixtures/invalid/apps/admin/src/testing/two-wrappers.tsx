import type { ReactNode } from "react";

type WrapperProps = Record<"children", ReactNode>;

/** テストに渡すラッパーを作る関数を、1つのファイルに2つ書いた例。 */
export const withSection = () => {
  const Wrapper = ({ children }: WrapperProps): ReactNode => (
    <section>{children}</section>
  );

  return Wrapper;
};

/** もう1つのラッパーを作る関数。 */
export const withArticle = () => {
  const Wrapper = ({ children }: WrapperProps): ReactNode => (
    <article>{children}</article>
  );

  return Wrapper;
};
