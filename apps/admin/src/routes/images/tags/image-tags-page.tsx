import type { ReactNode } from "react";

import { TagManager } from "@/features/image-tags/tag-manager";
import { ViewerBack } from "@/routes/images/viewer/viewer-back";
import { Center, Stack } from "@/ui/layout";

/** 画像一覧から開くタグ管理画面。 */
export const ImageTagsPage = (): ReactNode => (
  <Center width="page">
    <Stack gap={4}>
      <ViewerBack />
      <TagManager />
    </Stack>
  </Center>
);
