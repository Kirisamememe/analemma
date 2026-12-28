import { useState } from "react";

const COPIED_SHOWN_MS = 2000;

/** コピーした結果。 */
type CopyResult = {
  /** 書けたか。 */
  readonly _tag: "Copied" | "Failed";
};

/** 文字列をクリップボードに書き、その結果を返す操作。 */
export const useCopyText = (text: string) => {
  const [result, setResult] = useState<CopyResult>();

  const write = async (): Promise<CopyResult> => {
    try {
      await navigator.clipboard.writeText(text);

      return { _tag: "Copied" };
    } catch {
      return { _tag: "Failed" }; // 許可が無いか、クリップボードが使えない
    }
  };

  return {
    result: result?._tag,
    copy: async (): Promise<CopyResult["_tag"]> => {
      const next = await write();

      setResult(next);

      if (next._tag === "Copied") {
        setTimeout(() => {
          setResult((current) => (current === next ? undefined : current)); // 押し直した後の結果は消さない
        }, COPIED_SHOWN_MS);
      }

      return next._tag;
    },
  };
};
