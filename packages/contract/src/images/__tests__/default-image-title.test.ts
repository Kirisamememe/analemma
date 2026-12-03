import { describe, expect, test } from "bun:test";

import { defaultImageTitle } from "../default-image-title";

describe("defaultImageTitle", () => {
  test("拡張子を除いたファイル名を返すこと", () => {
    expect(defaultImageTitle("DSC01234.jpg")).toBe("DSC01234");
    expect(defaultImageTitle("IMG_0001.JPG")).toBe("IMG_0001");
    expect(defaultImageTitle("2026.05.01_sunset.heic")).toBe(
      "2026.05.01_sunset",
    );
    expect(defaultImageTitle("朝霧の湖.png")).toBe("朝霧の湖");
  });

  test("拡張子が無い名前や末尾のドット、パス区切りや前後の空白を整えること", () => {
    expect(defaultImageTitle("DSC01234")).toBe("DSC01234");
    expect(defaultImageTitle("photo.")).toBe("photo");
    expect(defaultImageTitle("  sea  .jpg")).toBe("sea");
    expect(defaultImageTitle("dir/sub/DSC01234.jpg")).toBe("DSC01234");
    expect(defaultImageTitle("dir\\sub\\DSC01234.jpg")).toBe("DSC01234");
  });

  test("有効なタイトルにならない名前では null を返すこと", () => {
    expect(defaultImageTitle(".jpg")).toBeNull();
    expect(defaultImageTitle("   .jpg")).toBeNull();
    expect(defaultImageTitle("")).toBeNull();
    expect(defaultImageTitle("   ")).toBeNull();
  });

  test("制御文字を除き、上限を超える名前はサロゲートペアを壊さずに切り詰めること", () => {
    expect(defaultImageTitle("a\nb\tc.jpg")).toBe("abc");
    expect(defaultImageTitle(`${"あ".repeat(199)}🌅.jpg`)).toBe(
      "あ".repeat(199),
    );
    expect(defaultImageTitle(`${"あ".repeat(205)}.jpg`)).toBe("あ".repeat(200));
  });
});
