import { type ReactNode, useId } from "react";

import { HStack } from "@analemma/ui/layout";
import { Text } from "@analemma/ui/typography";

/** 情報の欄のカードに渡す値。 */
type Props = {
  /** 見出し。 */
  title: ReactNode;
  /** 見出しの右に置く操作や件数。 */
  action: ReactNode;
  /** 見出しの線の下に置く中身。 */
  children: ReactNode;
};

/** 見出しの段と中身を線で分ける、情報の欄のカード。 */
export const PanelCard = ({ title, action, children }: Props): ReactNode => {
  const id = useId();

  return (
    <section aria-labelledby={id} className="rounded-control border bg-surface">
      <HStack
        className="min-h-12 border-b ps-4 pe-2"
        gap={3}
        justify="between"
        wrap={false}
      >
        <h2 id={id}>
          <Text as="span" variant="label">
            {title}
          </Text>
        </h2>
        <HStack className="shrink-0" gap={2} wrap={false}>
          {action}
        </HStack>
      </HStack>
      {children}
    </section>
  );
};
