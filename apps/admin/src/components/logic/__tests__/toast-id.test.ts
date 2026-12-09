import { describe, expect, test } from "bun:test";

import { toastId } from "../toast-id";

describe("toastId", () => {
  test("固定の種別はそのまま識別子として返す", () => {
    expect(toastId("log-out")).toBe("log-out");
    expect(toastId("add-passkey")).toBe("add-passkey");
  });

  test("対象を持つ種別は対象 ID とつないだ識別子を返す", () => {
    expect(toastId("image-publication", "img-1")).toBe(
      "image-publication:img-1",
    );
    expect(toastId("save-page-module", "page-1")).toBe(
      "save-page-module:page-1",
    );
  });
});
