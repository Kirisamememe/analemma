import { PUBLISHED_CACHE } from "@/features/images/delivery/serve-delivery-image";
import { openSourceFile } from "@/platform/open-source-file";

const FILE_URL = new URL("missing-image.svg", import.meta.url);

/** 外部用のポートで、本文の画像を出せないときに代わりに出す画像を返す handler。 */
export const serveMissingImage = (): Response =>
  new Response(openSourceFile(FILE_URL), {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": PUBLISHED_CACHE,
    },
  });
