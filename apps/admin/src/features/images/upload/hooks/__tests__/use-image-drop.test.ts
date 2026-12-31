import { cleanup, fireEvent, renderHook } from "@testing-library/react";
import { afterEach, expect, mock, test } from "bun:test";

import { useImageDrop } from "@/features/images/upload/hooks/use-image-drop";

afterEach(cleanup);

test("ドラッグしたまま子要素の上に移っても、画像をドロップできることを示し、画面を出ると消す", () => {
  const receive = mock<(files: readonly File[]) => void>();

  const { result } = renderHook(() =>
    useImageDrop(() => document.body, receive),
  );

  const child = document.createElement("span");

  document.body.append(child);
  const drag = { dataTransfer: new DataTransfer() };

  drag.dataTransfer.items.add(new File(["a"], "a.jpg"));
  fireEvent.dragEnter(document.body, drag);
  fireEvent.dragEnter(child, drag);
  fireEvent.dragLeave(document.body, drag);
  expect(result.current === document.body).toBe(true);
  fireEvent.dragLeave(child, drag);
  expect(result.current).toBeNull();
  child.remove();
});

test("ドロップした画像をまとめて渡し、続けてドロップした画像もそのときの受け取り先に渡す", () => {
  const first = mock<(files: readonly File[]) => void>();
  const next = mock<(files: readonly File[]) => void>();

  const { result, rerender, unmount } = renderHook(
    (receive: typeof first) => useImageDrop(() => document.body, receive),
    {
      initialProps: first,
    },
  );

  const data = new DataTransfer();
  const a = new File(["a"], "a.jpg");
  const b = new File(["b"], "b.heic");

  data.items.add(a);
  data.items.add(b);
  const drag = { dataTransfer: data };

  fireEvent.dragEnter(document.body, drag);
  expect(fireEvent.dragOver(document.body, drag)).toBe(false);
  expect(fireEvent.drop(document.body, drag)).toBe(false);
  expect(first.mock.calls).toEqual([[[a, b]]]);
  expect(result.current).toBeNull();

  rerender(next);
  fireEvent.dragEnter(document.body, drag);
  fireEvent.drop(document.body, drag);
  expect(next.mock.calls).toEqual([[[a, b]]]);

  unmount();
  expect(fireEvent.dragOver(document.body, drag)).toBe(true);
  expect(fireEvent.drop(document.body, drag)).toBe(true);
  expect(next).toHaveBeenCalledTimes(1);
});

test("テキストのドラッグはブラウザに任せる", () => {
  const receive = mock<(files: readonly File[]) => void>();

  const { result } = renderHook(() =>
    useImageDrop(() => document.body, receive),
  );

  const data = new DataTransfer();

  data.setData("text/plain", "画像の説明");
  const drag = { dataTransfer: data };

  expect(fireEvent.dragEnter(document.body, drag)).toBe(true);
  expect(fireEvent.dragOver(document.body, drag)).toBe(true);
  expect(fireEvent.drop(document.body, drag)).toBe(true);
  expect(result.current).toBeNull();
  expect(receive).not.toHaveBeenCalled();
});

test("画像をナビや Dialog の背景にドロップしても受け取らず、ファイルへの移動も防ぐ", () => {
  const main = document.createElement("main");
  const panel = document.createElement("section");
  const nav = document.createElement("nav");
  document.body.append(main, panel, nav);
  const receive = mock<(files: readonly File[]) => void>();

  const { result, rerender } = renderHook(
    (target: HTMLElement) => useImageDrop(() => target, receive),
    { initialProps: main },
  );

  const data = new DataTransfer();
  data.items.add(new File(["image"], "private.jpg"));
  const drag = { dataTransfer: data };
  fireEvent.dragEnter(main, drag);
  expect(result.current === main).toBe(true);
  fireEvent.dragEnter(nav, drag);
  expect(result.current).toBeNull();

  const over = () =>
    Object.assign(new Event("dragover", { bubbles: true, cancelable: true }), {
      dataTransfer: data,
    });

  expect(fireEvent(nav, over())).toBe(false);
  expect(data.dropEffect).toBe("none");
  expect(fireEvent.drop(nav, drag)).toBe(false);
  rerender(panel);
  fireEvent.drop(main, drag);
  expect(receive).not.toHaveBeenCalled();
  fireEvent(panel, over());
  expect(data.dropEffect).toBe("copy");
  fireEvent.drop(panel, drag);
  expect(receive).toHaveBeenCalledTimes(1);
  main.remove();
  panel.remove();
  nav.remove();
});

test("ドラッグ中に受け取り先が Dialog から画面に替わっても、画面を出ると消す", () => {
  const main = document.createElement("main");
  const panel = document.createElement("section");
  document.body.append(main, panel);

  const { result, rerender } = renderHook(
    (target: HTMLElement) =>
      useImageDrop(
        () => target,
        () => undefined,
      ),
    { initialProps: panel },
  );

  const drag = { dataTransfer: new DataTransfer() };

  drag.dataTransfer.items.add(new File(["a"], "a.jpg"));
  fireEvent.dragEnter(panel, drag);
  expect(result.current === panel).toBe(true);

  rerender(main);
  panel.remove();
  fireEvent.dragEnter(main, drag);
  expect(result.current === main).toBe(true);
  fireEvent.dragLeave(main, drag);
  expect(result.current).toBeNull();
  main.remove();
});

test("ドラッグ中に受け取り先が画面から Dialog に替わったら、示す範囲も Dialog に替える", () => {
  const main = document.createElement("main");
  const panel = document.createElement("section");
  document.body.append(main, panel);

  const { result, rerender } = renderHook(
    (target: HTMLElement) =>
      useImageDrop(
        () => target,
        () => undefined,
      ),
    { initialProps: main },
  );

  const drag = { dataTransfer: new DataTransfer() };

  drag.dataTransfer.items.add(new File(["a"], "a.jpg"));
  fireEvent.dragEnter(main, drag);
  expect(result.current === main).toBe(true);

  rerender(panel);
  fireEvent.dragOver(panel, drag);
  expect(result.current === panel).toBe(true);

  const child = document.createElement("span");

  panel.append(child);
  fireEvent.dragEnter(child, drag);
  fireEvent.dragLeave(panel, drag);
  expect(result.current === panel).toBe(true);
  fireEvent.dragLeave(child, drag);
  expect(result.current).toBeNull();
  main.remove();
  panel.remove();
});
