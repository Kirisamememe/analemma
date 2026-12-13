import { describe, expect, test } from "bun:test";

import { createValueStore } from "../value-store";

describe("値の入れ物", () => {
  test("書き換えた値を返し、足した関数に知らせ、外した関数には知らせない", () => {
    const { set, store } = createValueStore("Idle");
    const heard: string[] = [];

    const stop = store.subscribe(() => {
      heard.push(store.get());
    });

    expect(store.get()).toBe("Idle");

    set("Saving");

    expect(store.get()).toBe("Saving");
    expect(heard).toEqual(["Saving"]);

    stop();
    set("Idle");

    expect(heard).toEqual(["Saving"]);
  });

  test("今と同じ値を入れても知らせない", () => {
    const { set, store } = createValueStore(3);
    let heard = 0;

    store.subscribe(() => {
      heard += 1;
    });

    set(3);

    expect(heard).toBe(0);
  });
});
