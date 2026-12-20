import { describe, expect, test } from "bun:test";

import { toBodyImage } from "../body-image";

import { BODY_IMAGE_STATES as STATES } from "@/testing/body-editor/body-image-states";

const sized = (width: number) => ({
  width,
  height: width / 2,
  url: `/media/a/${String(width)}.avif`,
});

describe("toBodyImage", () => {
  test("幅 1280px 以上で一番小さい配信用の画像を、幅と高さと alt を添えて選ぶ", () => {
    expect(
      toBodyImage(
        {
          alt: "港の朝",
          status: "published",
          deliveryImages: [sized(640), sized(1280), sized(1920)],
        },
        STATES,
      ),
    ).toEqual({
      src: "/media/a/1280.avif",
      width: 1280,
      height: 640,
      alt: "港の朝",
    });
  });

  test("どれも 1280px に届かなければ一番大きいものを選び、alt が無ければ空にする", () => {
    expect(
      toBodyImage(
        {
          alt: null,
          status: "unpublished",
          deliveryImages: [sized(640), sized(900)],
        },
        STATES,
      ),
    ).toEqual({ src: "/media/a/900.avif", width: 900, height: 450, alt: "" });
  });

  test("画像が無ければ、無い画像の絵にする", () => {
    expect(toBodyImage(undefined, STATES)).toBe(STATES.missing);
  });

  test.each([
    { status: "processing", state: "converting" },
    { status: "unreadable", state: "failed" },
    { status: "interrupted", state: "failed" },
  ] as const)(
    "配信用の画像が無い $status の画像は、$state の絵にする",
    ({ status, state }) => {
      expect(
        toBodyImage({ alt: "港の朝", status, deliveryImages: [] }, STATES),
      ).toBe(STATES[state]);
    },
  );
});
