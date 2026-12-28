import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";

import { ImageDetail } from "@/features/images/detail/image-detail";
import { formatDateTime } from "@/i18n/format-date-time";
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
      image={{ ...image, updatedAt: "2031-12-31T23:59:00.000Z" }}
      next={undefined}
      onMove={() => undefined}
      previous={undefined}
    />,
    "ja",
  );

  return image;
};

describe("ImageDetail", () => {
  test("公開中の画像では、公開中であることと、足した日時を言語の書き方で出し、説明・alt・撮影の情報は、あるものだけを並べる", async () => {
    const image = open({
      description: "峠から見た。",
      camera: "FUJIFILM X-T5",
    });

    const panel = await screen.findByRole("complementary");

    expect(within(panel).getByText("公開中")).toBeDefined();
    expect(
      within(panel).getByText(
        `${formatDateTime("ja", image.createdAt)} に追加`,
      ),
    ).toBeDefined();
    expect(within(panel).getByText("峠から見た。")).toBeDefined();
    expect(within(panel).queryByText("alt")).toBeNull();
    expect(within(panel).getByText("FUJIFILM X-T5")).toBeDefined();
    expect(within(panel).queryByText("レンズ")).toBeNull();
    expect(within(panel).queryByText("撮影の情報はありません。")).toBeNull();
  });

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
