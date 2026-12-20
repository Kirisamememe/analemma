import { describe, expect, test } from "bun:test";

import { toBodyImageMap } from "../body-image-map";

import type { BodyImageStates } from "@/features/articles/body-images/logic/body-image";

const picture = (src: string) => ({ src, width: 3, height: 2, alt: src });

const STATES: BodyImageStates = {
  missing: picture("missing"),
  loading: picture("loading"),
  converting: picture("converting"),
  failed: picture("failed"),
};

const ID = "019b0000-0000-7000-8000-00000000000a";
const GONE = "019b0000-0000-7000-8000-0000000000ff";

describe("toBodyImageMap", () => {
  test("本文に書いた ID のまま、読めた画像・無い画像・画像の ID の形でない ID を引ける", () => {
    const written = ID.toUpperCase();

    const images = toBodyImageMap({
      ids: [written, GONE, "foo"],
      loaded: [
        {
          id: ID,
          alt: null,
          status: "unpublished",
          deliveryImages: [{ width: 640, height: 320, url: "/media/a.avif" }],
        },
      ],
      states: STATES,
    });

    expect([...images]).toEqual([
      [written, { src: "/media/a.avif", width: 640, height: 320, alt: "" }],
      [GONE, STATES.missing],
      ["foo", STATES.missing],
    ]);
  });

  test("読み終えるまでと読めなかったときは、画像の ID の形の ID を、無いことにせず読み込み中の絵にする", () => {
    expect([
      ...toBodyImageMap({
        ids: [ID, "foo"],
        loaded: undefined,
        states: STATES,
      }),
    ]).toEqual([
      [ID, STATES.loading],
      ["foo", STATES.missing],
    ]);
  });

  test("変換中と変換できなかった画像は、それぞれの絵にする", () => {
    const images = toBodyImageMap({
      ids: [ID, GONE],
      loaded: [
        { id: ID, alt: null, status: "processing", deliveryImages: [] },
        { id: GONE, alt: null, status: "unreadable", deliveryImages: [] },
      ],
      states: STATES,
    });

    expect([...images.values()]).toEqual([STATES.converting, STATES.failed]);
  });
});
