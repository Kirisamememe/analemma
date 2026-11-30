import type { ReactNode } from "react";

import { Center, Stack } from "@analemma/ui/layout";

import { TagManager } from "@/features/image-tags/tag-manager";
import { ViewerBack } from "@/routes/images/viewer/viewer-back";

/** 画像一覧から開くタグ管理画面。 */
export const ImageTagsPage = (): ReactNode => (
  <Center width="page">
    <Stack gap={4}>
      <ViewerBack />
      <TagManager />
    </Stack>
  </Center>
);
