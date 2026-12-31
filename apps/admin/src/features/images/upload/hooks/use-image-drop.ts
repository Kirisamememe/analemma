import { useEffect, useEffectEvent, useState } from "react";

const carriesFiles = (data: DataTransfer | null): data is DataTransfer =>
  data !== null &&
  (data.types.includes("Files") ||
    Array.from(data.items).some((item) => item.kind === "file"));

/** 画像の一覧と、その上に開いた Dialog にドロップした画像を受け取り、ドラッグ中の画像が上にある受け取り先を返す。 */
export const useImageDrop = (
  findTarget: () => HTMLElement | null,
  onFiles: (files: readonly File[]) => void,
): HTMLElement | null => {
  const [dragged, setDragged] = useState<HTMLElement | null>(null);
  const receive = useEffectEvent(onFiles);
  const currentTarget = useEffectEvent(findTarget);

  useEffect(() => {
    let depth = 0;
    let shown: HTMLElement | null = null;

    const show = (target: HTMLElement | null): void => {
      if (target !== shown) depth = 0; // ドラッグ中に Dialog が閉じると、前の受け取り先から出たことは届かない

      shown = target;
      setDragged(target);
    };

    const reset = (): void => {
      show(null);
    };

    const accept = (event: DragEvent): HTMLElement | null => {
      const target = currentTarget();

      return target !== null &&
        event.target instanceof Node &&
        target.contains(event.target) &&
        !target.closest("[inert], [aria-hidden=true]")
        ? target
        : null;
    };

    const enter = (event: DragEvent): void => {
      if (!carriesFiles(event.dataTransfer)) return;

      event.preventDefault();

      const target = accept(event);

      show(target);

      if (target !== null) depth += 1;
    };

    const over = (event: DragEvent): void => {
      const { dataTransfer } = event;

      if (!carriesFiles(dataTransfer)) return;

      event.preventDefault();

      const target = accept(event);

      dataTransfer.dropEffect = target === null ? "none" : "copy";

      if (target === shown) return;

      show(target); // ドラッグ中に、保存が始まったか、Dialog が開いたか閉じたとき

      if (target !== null) depth = 1;
    };

    const leave = (event: DragEvent): void => {
      if (accept(event) === null) return;

      depth = Math.max(0, depth - 1);

      if (depth === 0) reset();
    };

    const drop = (event: DragEvent): void => {
      if (!carriesFiles(event.dataTransfer)) return;

      event.preventDefault();
      const files = Array.from(event.dataTransfer.files);

      reset();

      if (accept(event) !== null && files.length > 0) receive(files);
    };

    const controller = new AbortController();
    const options = { capture: true, signal: controller.signal };

    window.addEventListener("dragenter", enter, options);
    window.addEventListener("dragover", over, options);
    window.addEventListener("dragleave", leave, options);
    window.addEventListener("drop", drop, options);
    window.addEventListener("dragend", reset, options);

    return () => {
      controller.abort();
    };
  }, []);

  return dragged;
};
