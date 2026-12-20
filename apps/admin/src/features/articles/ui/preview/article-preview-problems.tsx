import type { ReactNode } from "react";

import { HStack, VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Notice } from "@analemma/ui/primitives/notice";
import { Text } from "@analemma/ui/typography";

/** 記事情報に直す所があることの知らせに渡す値。 */
type Props = {
  /** 直す所があることを伝える見出し。 */
  title: string;
  /** 欄ごとの直し方。 */
  messages: readonly string[];
  /** 直しに戻る操作の文言。 */
  fixLabel: string;
  /** 記事情報の欄を開いて、編集の画面に戻る関数。 */
  onFix: () => void;
};

/** 公開か更新の前に直す記事情報と、直しに戻る操作の知らせ。 */
export const ArticlePreviewProblems = ({
  title,
  messages,
  fixLabel,
  onFix,
}: Props): ReactNode => (
  <Notice icon="circle-alert" tone="warning">
    <HStack gap={3} justify="between">
      <VStack gap={0.5}>
        <Text as="span" variant="label">
          {title}
        </Text>
        {messages.map((message) => (
          <Text as="span" key={message}>
            {message}
          </Text>
        ))}
      </VStack>
      <Button size="sm" onPress={onFix}>
        {fixLabel}
      </Button>
    </HStack>
  </Notice>
);
