import { describe, expect, test } from "bun:test";

import { coverSourceOf } from "../cover-source";

const small = { url: "/media/a-480.webp", width: 480, height: 320 };
const large = { url: "/media/a-960.webp", width: 960, height: 640 };

describe("coverSourceOf", () => {
  test("一番幅の小さな画像と、幅の違う候補を返す", () => {
    expect(coverSourceOf({ id: "i1", deliveryImages: [small, large] })).toEqual(
      {
        smallest: small,
        srcSet: "/media/a-480.webp 480w, /media/a-960.webp 960w",
      },
    );
  });

  test("カバーが無いときと、配信用の画像をまだ作っていないときは、何も返さない", () => {
    expect(coverSourceOf(null)).toBeUndefined();
    expect(coverSourceOf({ id: "i1", deliveryImages: [] })).toBeUndefined();
  });
});
