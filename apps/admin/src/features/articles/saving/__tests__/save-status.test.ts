import { describe, expect, test } from "bun:test";

import { createSaveStatusStore } from "../save-status";

const IDLE = { phase: "Idle", place: "server", lastSavedAt: null } as const;

const SAVING = { ...IDLE, phase: "Saving" } as const;

describe("保存の状態の入れ物", () => {
  test("書き換えた状態を返し、足した関数に知らせ、外した関数には知らせない", () => {
    const store = createSaveStatusStore(IDLE);
    const heard: string[] = [];

    const stop = store.subscribe(() => {
      heard.push(store.get().phase);
    });

    expect(store.get()).toBe(IDLE);

    store.set(SAVING);

    expect(store.get()).toBe(SAVING);
    expect(heard).toEqual(["Saving"]);

    stop();
    store.set(IDLE);

    expect(heard).toEqual(["Saving"]);
  });
});
