import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";

import { ImageDetail } from "@/features/images/detail/image-detail";
import {
  createImageRoutes,
  type FakeImageSeed,
} from "@/testing/fake-routes/create-image-routes";
import { renderWithI18n } from "@/testing/render-with-i18n";
import { sampleImage } from "@/testing/sample-images";

afterEach(cleanup);

const open = (seed: FakeImageSeed) => {
  const server = createImageRoutes([seed]);
  const [image] = server.images();

  if (image === undefined) throw new Error("画像がありません");

  renderWithI18n(
    <ImageDetail
      image={image}
      next={undefined}
      onMove={() => undefined}
      previous={undefined}
    />,
    "ja",
  );
};

describe("ImageDetail", () => {
  test.each([
    ["山あいの湖", "山あいの湖"],
    [null, "無題の画像"],
  ])("alt がない画像も名前で探せる (%s)", (title, name) => {
    open({ title, deliveryImages: sampleImage("morning-lake") });
    expect(screen.getByRole("img", { name })).toBeDefined();
  });

  test("タイトル・説明・alt・撮影の情報が無ければ、無いことが分かるように出す", async () => {
    open({ published: false });

    const panel = await screen.findByRole("complementary");

    expect(
      within(panel).getByRole("heading", { level: 1, name: "無題の画像" }),
    ).toBeDefined();
    expect(within(panel).getByText("非公開")).toBeDefined();
    expect(within(panel).queryByText("説明")).toBeNull();
    expect(within(panel).getByText("撮影の情報はありません。")).toBeDefined();
    expect(screen.getByText("表示用の画像がまだありません")).toBeDefined();
  });
});
