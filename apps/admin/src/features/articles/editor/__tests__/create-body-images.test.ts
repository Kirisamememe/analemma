import { describe, expect, test } from "bun:test";

import { createBodyImages } from "../create-body-images";

import type { StoredImage } from "@/features/articles/body-images/logic/body-image";
import type { BodyImageMap } from "@/features/articles/editor/logic/body-editor";
import { BODY_IMAGE_STATES as STATES } from "@/testing/body-editor/body-image-states";

const DELIVERY = [{ width: 1280, height: 853, url: "/media/a/1280.avif" }];

const id = (suffix: string): string =>
  `019b0000-0000-7000-8000-00000000000${suffix}`;

const stored = (
  imageId: string,
  deliveryImages: StoredImage["deliveryImages"] = DELIVERY,
): StoredImage => ({
  id: imageId,
  alt: null,
  deliveryImages,
});

const DRAWN = { src: "/media/a/1280.avif", width: 1280, height: 853, alt: "" };

/** 読んだ ID の並びと、知らせた一覧を残す、fake の読み取り。 */
const setUp = (library: readonly StoredImage[]) => {
  const loads: (readonly string[])[] = [];
  const changes: BodyImageMap[] = [];
  const state = { isFailing: false };
  const waits: (() => void)[] = [];

  const images = createBodyImages({
    load: async (ids) => {
      loads.push(ids);

      await new Promise<void>((resolve) => {
        waits.push(resolve);
      });

      if (state.isFailing) throw new Error("読めません");

      const lower = new Set(ids.map((asked) => asked.toLowerCase()));

      return library.filter((image) => lower.has(image.id));
    },
    states: STATES,
    onChange: (next) => {
      changes.push(next);
    },
  });

  const settle = async (): Promise<void> => {
    await Bun.sleep(0);
    waits.shift()?.();
    await Bun.sleep(0);
  };

  return { images, loads, changes, state, settle };
};

describe("createBodyImages", () => {
  test("続けて受け取った ID を1回でまとめて読み、本文に書いた ID のまま一覧に足す", async () => {
    const written = id("a").toUpperCase();

    const { images, loads, changes, settle } = setUp([
      stored(id("a")),
      stored(id("b")),
    ]);

    images.request(written);
    images.request(id("b"));
    images.request(written);
    await settle();

    expect(loads).toEqual([[written, id("b")]]);
    expect(changes).toEqual([
      new Map([
        [written, DRAWN],
        [id("b"), DRAWN],
      ]),
    ]);
    expect([images.current()]).toEqual(changes);
  });

  test("無い画像も配信用の画像が無い画像も、同じプレースホルダー画像にし、どちらも読み直さない", async () => {
    const { images, loads, changes, settle } = setUp([stored(id("a"), [])]);

    images.request(id("a"));
    images.request(id("c"));
    await settle();
    images.request(id("a"));
    images.request(id("c"));
    await settle();

    expect(loads).toHaveLength(1);
    expect(changes).toEqual([
      new Map([
        [id("a"), STATES.missing],
        [id("c"), STATES.missing],
      ]),
    ]);
  });

  test("画像の ID の形式に合わない ID は、読まずに専用の画像にし、知らせを受けた処理が終わってから渡す", async () => {
    const { images, loads, changes, settle } = setUp([]);

    images.request("harbor");
    expect(changes).toEqual([]);
    await settle();

    expect(loads).toEqual([]);
    expect(changes).toEqual([new Map([["harbor", STATES.missing]])]);
  });

  test("読んでいる間と、読めなかったときは、一覧に足さない", async () => {
    const { images, changes, state, settle } = setUp([]);

    state.isFailing = true;
    images.request(id("a"));
    await Bun.sleep(0);

    expect(changes).toEqual([]);

    await settle();

    expect(changes).toEqual([]);
  });

  test("読んでいる間に受け取った ID は、読み終えてから次の1回でまとめて読む", async () => {
    const { images, loads, changes, settle } = setUp([
      stored(id("a")),
      stored(id("b")),
    ]);

    images.request(id("a"));
    await Bun.sleep(0);
    images.request(id("b"));
    await Bun.sleep(0);

    expect(loads).toEqual([[id("a")]]);

    await settle();
    await settle();

    expect(loads).toEqual([[id("a")], [id("b")]]);
    expect(changes.at(-1)).toEqual(
      new Map([
        [id("a"), DRAWN],
        [id("b"), DRAWN],
      ]),
    );
  });

  test("足した画像は、読み直さずに描く", async () => {
    const { images, loads, changes, settle } = setUp([]);

    images.put(stored(id("a")));
    images.request(id("a"));
    await settle();

    expect(loads).toEqual([]);
    expect(changes).toEqual([new Map([[id("a"), DRAWN]])]);
  });

  test("読めなかった ID は、次に受け取ったときに読み直す", async () => {
    const { images, loads, changes, state, settle } = setUp([stored(id("a"))]);

    state.isFailing = true;
    images.request(id("a"));
    await settle();

    expect(changes).toEqual([]);

    state.isFailing = false;
    images.request(id("a"));
    await settle();

    expect(loads).toEqual([[id("a")], [id("a")]]);
    expect(changes).toEqual([new Map([[id("a"), DRAWN]])]);
  });
});
