import { useState } from "react";

/** ナビの選択を閉じるときの hover 表示。 */
export const useNavSelectHover = () => {
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(false);

  const clear = (): void => {
    setHovered(false);
  };

  const watch = (button: HTMLButtonElement | null) => {
    if (!button) return;

    const update = (event: PointerEvent): void => {
      const { left, right, top, bottom } = button.getBoundingClientRect();
      setHovered(
        event.pointerType === "mouse" &&
          event.clientX >= left &&
          event.clientX < right &&
          event.clientY >= top &&
          event.clientY < bottom,
      );
    };

    const controller = new AbortController();
    const { signal } = controller;
    const capture = { capture: true, signal };
    const doc = button.ownerDocument;

    if (open) doc.addEventListener("pointerup", update, capture);

    if (hovered) {
      doc.addEventListener("pointermove", update, capture);
      doc.documentElement.addEventListener("pointerleave", clear, { signal });
      doc.defaultView?.addEventListener("blur", clear, { signal });
    }

    return () => {
      controller.abort();
    };
  };

  return {
    attach: open || hovered ? watch : undefined,
    hovered,
    clear,
    setOpen,
  };
};
