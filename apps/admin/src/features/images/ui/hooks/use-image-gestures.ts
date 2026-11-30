import { type PointerEvent, useRef, useState } from "react";

import { toSwipe } from "../logic/swipe";

type ImagePointer = Pick<
  PointerEvent,
  | "isPrimary"
  | "pointerType"
  | "target"
  | "pointerId"
  | "clientX"
  | "clientY"
  | "timeStamp"
>;

type GestureOptions = {
  /** スワイプを始める画像の ID。 */
  imageId?: string | undefined;
  /** 画像や情報を取得しているか。 */
  disabled?: boolean;
};

/** 画像のタップとスワイプを扱う。 */
export const useImageGestures = (
  onSwipe: (direction: "previous" | "next") => void,
  { imageId, disabled = false }: GestureOptions = {},
) => {
  const touch = useRef<{
    /** 指を置いたときのイベント。 */
    event: ImagePointer;
    /** 指を置いた画像の ID。 */
    imageId: string | undefined;
  }>(undefined);

  const [controlsVisible, setControlsVisible] = useState(false);

  const onPointerDown = (event: ImagePointer) => {
    touch.current = undefined;

    if (
      disabled ||
      !event.isPrimary ||
      event.pointerType === "mouse" ||
      (event.target instanceof Element && event.target.closest("a, button"))
    ) {
      return;
    }

    touch.current = { event, imageId };
  };

  const onPointerCancel = () => {
    touch.current = undefined;
  };

  const onPointerUp = (event: ImagePointer) => {
    const origin = touch.current;
    const start = origin?.event;

    touch.current = undefined;

    if (
      disabled ||
      origin?.imageId !== imageId ||
      start?.pointerId !== event.pointerId
    ) {
      return;
    }

    const dx = event.clientX - start.clientX;
    const dy = event.clientY - start.clientY;
    const duration = event.timeStamp - start.timeStamp;
    const direction = toSwipe({ dx, dy, duration });

    if (direction !== undefined) onSwipe(direction);
    else if (Math.hypot(dx, dy) <= 10 && duration < 500) {
      setControlsVisible((visible) => !visible);
    }
  };

  return {
    controlsVisible,
    handlers: { onPointerDown, onPointerCancel, onPointerUp },
  };
};
