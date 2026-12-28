import { type ReactNode, useId } from "react";

import { VStack } from "@analemma/ui/layout";
import { Heading } from "@analemma/ui/typography";

/** フォームの部分に渡す値。 */
type Props = {
  /** 部分の見出し。 */
  title: string;
  /** 部分に並べる入力欄。 */
  children: ReactNode;
};

/** メタデータと種類のフィールドを見分けるための、見出しを付けたフォームの部分。 */
export const FormPart = ({ title, children }: Props): ReactNode => {
  const id = useId();

  return (
    <VStack aria-labelledby={id} as="section" gap={6}>
      <Heading className="border-b pb-3" id={id} level={2} variant="page">
        {title}
      </Heading>
      {children}
    </VStack>
  );
};
