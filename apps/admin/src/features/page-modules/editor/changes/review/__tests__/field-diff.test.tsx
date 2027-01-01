import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import type { FieldDefinition } from "@analemma/contract";

import { FieldDiff } from "../field-diff";

import type { FakeRoutes } from "@/testing/create-fake-api";
import { createTestApp } from "@/testing/create-test-app";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { withAppProviders } from "@/testing/hook-wrappers";
import { SAMPLE_IMAGES } from "@/testing/sample-images";

afterEach(cleanup);

const MISSING = "019affff-0000-7000-8000-0000000000ff";
const library = createImageRoutes(SAMPLE_IMAGES);

const definition = {
  type: "image",
  key: "cover",
  label: "表紙",
  optional: true,
} satisfies FieldDefinition;

const imageOf = (title: string) => {
  const found = library.images().find((image) => image.title === title);

  if (found === undefined) throw new Error(title);

  return found;
};

const show = (
  { before, after }: Record<"before" | "after", string | null>,
  routes: FakeRoutes = {},
) => {
  const app = createTestApp({
    path: "/enroll",
    routes: { ...library.routes, ...routes },
  });

  app.queryClient.setDefaultOptions({ queries: { retry: false } });
  render(<FieldDiff after={after} before={before} definition={definition} />, {
    wrapper: withAppProviders(app),
  });
};

test("画像は、前、後の順に並べて見せる", async () => {
  const before = { ...imageOf("夕暮れの稜線"), alt: "前の画像" };
  const after = { ...imageOf("海霧のパノラマ"), alt: "後の画像" };

  show(
    { before: before.id, after: after.id },
    {
      "admin/images/get": ({ id }) => ({
        output: id === before.id ? before : after,
      }),
    },
  );
  await screen.findByRole("img", { name: "後の画像" });
  await screen.findByRole("img", { name: "前の画像" });
  expect(
    screen
      .getAllByRole<HTMLImageElement>("img", { name: /の画像$/v })
      .map(({ alt }) => alt),
  ).toEqual(["前の画像", "後の画像"]);
});

test("選んでいなかった側は「未入力」、削除された画像は「削除された画像です」と出す", async () => {
  show({ before: MISSING, after: null });
  expect(await screen.findByText("削除された画像です")).toBeDefined();
  expect(screen.getByText("未入力")).toBeDefined();
  expect(screen.queryByText(MISSING)).toBeNull();
});

test("画像を取得できなければ、読み込めなかったことを出す", async () => {
  show(
    { before: MISSING, after: null },
    {
      "admin/images/get": () => ({
        error: "INTERNAL_SERVER_ERROR",
        defined: false,
      }),
    },
  );
  expect(await screen.findByText("画像を読み込めませんでした")).toBeDefined();
});

test("配信用の画像が無ければ、画像の名前を出す", async () => {
  const image = { ...imageOf("夕暮れの稜線"), deliveryImages: [] };

  show(
    { before: image.id, after: null },
    { "admin/images/get": () => ({ output: image }) },
  );
  expect(await screen.findByText("夕暮れの稜線")).toBeDefined();
});
