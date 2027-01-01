import { useEffect, useState } from "react";

const createUploadStop = () => {
  let active = true;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const clear = (): void => {
    clearTimeout(timer);
    timer = undefined;
  };

  return {
    isActive: (): boolean => active,
    isWaiting: (): boolean => timer !== undefined,
    start: (): void => {
      active = true;
    },
    stop: (): void => {
      active = false;
      clear();
    },
    wait: (ms: number, onReady: () => void): void => {
      clear();

      if (!active) return;

      timer = setTimeout(() => {
        timer = undefined;
        onReady();
      }, ms);
    },
  };
};

/** 画像の一覧にいる間だけ、残りの送信と受付が空くのを待つ timer を続ける。 */
export const useUploadStop = () => {
  const [control] = useState(createUploadStop);

  useEffect(() => {
    control.start(); // 開発時の StrictMode は、アンマウントしてすぐに再マウントする

    return control.stop;
  }, [control]);

  return control;
};
