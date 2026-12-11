import { describe, expect, test } from "bun:test";

import { toSaveStatusLine } from "../save-status-line";

const SAVED_AT = "2026-12-08T02:15:00.000Z";

describe("toSaveStatusLine", () => {
  test("開いたままなら、開いた記事の最終更新日時を、server に保存した日時として出す", () => {
    expect(
      toSaveStatusLine({
        phase: "Idle",
        place: "server",
        lastSavedAt: SAVED_AT,
      }),
    ).toEqual({
      state: "SavedOnServer",
      label: "articles.editor.savedAt",
      savedAt: SAVED_AT,
    });
  });

  test("出せる日時が無ければ、何も出さない", () => {
    expect(
      toSaveStatusLine({ phase: "Idle", place: "server", lastSavedAt: null }),
    ).toBeNull();
  });

  test("保存先が変わってから初めての保存の間は、日時を出さずに、保存していることだけを伝える", () => {
    expect(
      toSaveStatusLine({ phase: "Saving", place: "server", lastSavedAt: null }),
    ).toEqual({
      state: "Saving",
      label: "articles.editor.saving",
      savedAt: null,
    });
  });

  test("保存できたら、保存先に合わせて、保存できた日時を出す", () => {
    expect(
      toSaveStatusLine({
        phase: "Saved",
        place: "server",
        lastSavedAt: SAVED_AT,
      }),
    ).toEqual({
      state: "SavedOnServer",
      label: "articles.editor.savedAt",
      savedAt: SAVED_AT,
    });
    expect(
      toSaveStatusLine({
        phase: "Saved",
        place: "browser",
        lastSavedAt: SAVED_AT,
      }),
    ).toEqual({
      state: "SavedInBrowser",
      label: "articles.editor.backedUpAt",
      savedAt: SAVED_AT,
    });
  });

  test("2回目からの保存の間は、前に保存できた日時を出したままにする", () => {
    expect(
      toSaveStatusLine({
        phase: "Saving",
        place: "browser",
        lastSavedAt: SAVED_AT,
      }),
    ).toEqual({
      state: "Saving",
      label: "articles.editor.saving",
      savedAt: SAVED_AT,
    });
  });

  test("保存できなかったら、保存先に合わせて、失敗を短く出す", () => {
    expect(
      toSaveStatusLine({
        phase: "Failed",
        place: "server",
        lastSavedAt: SAVED_AT,
      }),
    ).toEqual({
      state: "Failed",
      label: "articles.editor.saveFailed",
      message: "articles.editor.notSaved",
    });
    expect(
      toSaveStatusLine({
        phase: "Failed",
        place: "browser",
        lastSavedAt: null,
      }),
    ).toEqual({
      state: "Failed",
      label: "articles.editor.backupFailed",
      message: "articles.editor.notBackedUp",
    });
  });
});
