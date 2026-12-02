import { expect, test } from "bun:test";

import type { DirectiveDrawing } from "@analemma/markdown-editor";

import { imageDrawing } from "../image-drawing";

const harbor = {
  src: "/media/harbor-1280.avif",
  width: 1280,
  height: 853,
  alt: "港の朝",
};

const drawing: DirectiveDrawing = imageDrawing({
  images: new Map([["harbor", harbor]]),
});

test("画像の directive の名前を持つこと", () => {
  expect(drawing.name).toBe("image");
});

test("一覧にある ID の画像を返すこと", () => {
  expect(drawing.figure({ name: "image", attributes: { id: "harbor" } })).toBe(
    harbor,
  );
});

test("一覧に無い ID では、何も返さないこと", () => {
  expect(
    drawing.figure({ name: "image", attributes: { id: "pier" } }),
  ).toBeUndefined();
});

test("ID が無い directive と、ほかの属性を書いた directive では、何も返さないこと", () => {
  expect(drawing.figure({ name: "image", attributes: {} })).toBeUndefined();

  expect(
    drawing.figure({
      name: "image",
      attributes: { id: "harbor", class: "wide" },
    }),
  ).toBeUndefined();
});
