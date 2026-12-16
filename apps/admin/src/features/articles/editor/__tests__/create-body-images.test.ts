import { describe, expect, test } from "bun:test";

import { type StoredImage, createBodyImages } from "../create-body-images";

import type { BodyImageMap } from "@/features/articles/editor/logic/body-editor";

const id = (suffix: string): string =>
  `019b0000-0000-7000-8000-00000000000${suffix}`;

const stored = (imageId: string, deliveryImages = DELIVERY): StoredImage => ({
  id: imageId,
  alt: null,
  deliveryImages,
});

const DELIVERY = [{ width: 1280, height: 853, url: "/media/a/1280.avif" }];

const DRAWN = { src: "/media/a/1280.avif", width: 1280, height: 853, alt: "" };

/** 読んだ ID の並びと、知らせた一覧を残す、作り物の読み取り。 */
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

  test("無い画像と配信用の画像の無い画像は一覧に足さず、読み直しもしない", async () => {
    const { images, loads, changes, settle } = setUp([stored(id("a"), [])]);

    images.request(id("a"));
    images.request(id("c"));
    await settle();
    images.request(id("a"));
    images.request(id("c"));
    await settle();

    expect(loads).toHaveLength(1);
    expect(changes).toEqual([]);
  });

  test("画像の ID の形でない ID は、読まない", async () => {
    const { images, loads, settle } = setUp([]);

    images.request("harbor");
    await settle();

    expect(loads).toEqual([]);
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

  test("足した画像は読み直さず、配信用の画像がまだ無い画像だけは、描くときに読む", async () => {
    const { images, loads, changes, settle } = setUp([stored(id("b"))]);

    images.put(stored(id("a")));
    images.put(stored(id("b"), []));
    images.request(id("a"));
    images.request(id("b"));
    await settle();

    expect(loads).toEqual([[id("b")]]);
    expect(changes.at(-1)).toEqual(
      new Map([
        [id("a"), DRAWN],
        [id("b"), DRAWN],
      ]),
    );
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
