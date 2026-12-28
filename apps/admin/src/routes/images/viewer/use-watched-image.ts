import { useConversionPolling } from "@/components/images/hooks/use-conversion-polling";
import { useImage } from "@/components/images/hooks/use-image";
import { isConverting } from "@/queries/image-query";

/** ID で画像を取得し、変換中の間は、変換が終わるまで取り直す。 */
export const useWatchedImage = (id: string, pollMs?: number) => {
  const query = useImage(id, { keepsDataOnRefreshError: true });

  const converting =
    query._tag === "Loaded" &&
    query.data._tag === "Succeeded" &&
    isConverting(query.data.data)
      ? query.data
      : undefined;

  useConversionPolling(converting === undefined ? null : id, {
    pollMs,
    loaded: converting,
  });

  return query;
};
