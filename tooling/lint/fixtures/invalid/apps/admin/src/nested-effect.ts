import { useEffect } from "react";

/** html 要素に設定を反映する hook。 */
export function useHtmlPreferences() {
  useEffect(() => undefined, []);

  const run = function () {
    useEffect(() => undefined, []);
  };

  return run;
}

/** 見出しの空白を取る hook。 */
export const useTrimmedHeading = (useEffect: (value: string) => string) =>
  useEffect(" title ");
