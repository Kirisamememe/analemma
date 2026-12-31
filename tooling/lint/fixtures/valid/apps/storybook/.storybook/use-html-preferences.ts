import { useEffect, useEffectEvent } from "react";

/** html 要素に設定を反映する hook。 */
export const useHtmlPreferences = () => {
  const onEffect = useEffectEvent(() =>
    window.dispatchEvent(new Event("ready")),
  );

  useEffect(() => {
    onEffect();
  }, []);
};
