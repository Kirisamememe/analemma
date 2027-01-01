import { expect, test } from "bun:test";

import type { DirectiveDrawing } from "@analemma/markdown-editor";

import { imageDrawing } from "../image-drawing";

const harbor = {
  src: "/media/harbor-1280.avif",
  width: 1280,
  height: 853,
  alt: "港の朝",
};

const loading = {
  src: "/loading.svg",
  width: 1200,
  height: 800,
  alt: "読み込み中",
};

const drawing: DirectiveDrawing = imageDrawing({
  loading,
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

test("一覧に無い ID では、読み込み中の画像を返すこと", () => {
  expect(drawing.figure({ name: "image", attributes: { id: "pier" } })).toBe(
    loading,
  );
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

test("構文の正しい directive のうち、一覧に無い ID だけを、知らせること", () => {
  const missing: string[] = [];

  const reporting = imageDrawing({
    loading,
    images: new Map([["harbor", harbor]]),
    onMissing: (id) => {
      missing.push(id);
    },
  });

  reporting.figure({ name: "image", attributes: { id: "harbor" } });
  reporting.figure({ name: "image", attributes: { id: "pier" } });
  reporting.figure({ name: "image", attributes: {} });
  reporting.figure({
    name: "image",
    attributes: { id: "quay", class: "wide" },
  });

  expect(missing).toEqual(["pier"]);
});
