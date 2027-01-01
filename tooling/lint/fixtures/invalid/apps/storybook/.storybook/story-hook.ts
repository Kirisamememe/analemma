import * as React from "react";

/** story の設定を反映する hook。 */
export const useStoryPreferences = () => {
  React.useEffect(() => undefined, []);
};

/** html 要素に設定を反映する hook。 */
export const useHtmlPreferences = function () {
  React.useLayoutEffect(() => undefined, []);
};
