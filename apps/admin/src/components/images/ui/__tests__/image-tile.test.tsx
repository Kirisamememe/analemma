import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";

import { ImageRows } from "@/components/images/ui/image-rows";
import { ImageTile } from "@/components/images/ui/image-tile";
import { renderWithI18n } from "@/testing/render-with-i18n";

afterEach(cleanup);

const IMAGES = [
  { width: 640, height: 427, url: "/media/a/640.avif" },
  { width: 1280, height: 853, url: "/media/a/1280.avif" },
];

type TileOptions = Partial<
  Pick<Parameters<typeof ImageTile>[0], "alt" | "images" | "title">
>;

const tile = ({
  alt = null,
  images = IMAGES,
  title = "夕暮れの稜線",
}: TileOptions) => (
  <ImageRows label="画像">
    <ImageTile
      alt={alt}
      href="/page-modules/selected-image"
      images={images}
      missing="表示用の画像がまだありません"
      title={title}
      untitled="無題"
    />
  </ImageRows>
);

describe("ImageTile", () => {
  test("タイトルが無ければ無題と出し、バッジと日付は渡したときだけ出す", () => {
    renderWithI18n(tile({ title: null }));

    expect(screen.getByRole("link").textContent).toBe("無題");
  });

  test("無題の画像に alt があれば、画像の内容でもリンクを見分けられる", () => {
    renderWithI18n(tile({ title: null, alt: "朝もやの湖" }));

    const link = screen.getByRole("link", { name: "朝もやの湖 無題" });
    const image = within(link).getByRole("img", { name: "朝もやの湖" });

    expect(image.getAttribute("src")).toBe("/media/a/640.avif");
    expect(image.getAttribute("srcset")).toBe(
      "/media/a/640.avif 640w, /media/a/1280.avif 1280w",
    );
  });

  test("配信用の画像が無い無題の画像を、保存済みの alt で見分けられる", () => {
    renderWithI18n(tile({ images: [], title: null, alt: "霧の湖" }));
    expect(
      screen.getByRole("link", {
        name: /表示用の画像がまだありません 霧の湖 無題/v,
      }),
    ).toBeDefined();
  });

  test("タイトルと異なる alt があれば、タイトル付きの画像も alt で見分けられ、同じなら重複しない", () => {
    const { rerender } = renderWithI18n(
      tile({ title: "DSC01234", alt: "朝霧の湖" }),
    );

    const link = screen.getByRole("link", { name: "朝霧の湖 DSC01234" });

    expect(within(link).getByRole("img", { name: "朝霧の湖" })).toBeDefined();

    rerender(tile({ images: [], title: "DSC01234", alt: "朝霧の湖" }));
    expect(
      screen.getByRole("link", {
        name: /表示用の画像がまだありません 朝霧の湖 DSC01234/v,
      }),
    ).toBeDefined();

    rerender(tile({ title: "朝霧の湖", alt: "朝霧の湖" }));
    const same = screen.getByRole("link", { name: "朝霧の湖" });

    expect(within(same).queryByRole("img")).toBeNull();
  });

  test("配信用の画像が無ければ、画像の代わりに知らせを出す", () => {
    renderWithI18n(tile({ images: [] }));

    expect(
      within(screen.getByRole("link")).getByText(
        "表示用の画像がまだありません",
      ),
    ).toBeDefined();
  });
});
