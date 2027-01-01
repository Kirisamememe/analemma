import { describe, expect, test } from "bun:test";

import { uploadImage } from "../upload-image";

import { createFakeApi } from "@/testing/create-fake-api";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";

const reply = (error: "SERVICE_UNAVAILABLE" | "INTERNAL_SERVER_ERROR") =>
  createFakeApi({
    ...createImageRoutes([]).routes,
    "admin/images/upload": () => ({ error, defined: false }),
  }).api;

describe("uploadImage", () => {
  test("ファイルから作った画像を返し、受けない形式は Unsupported にする", async () => {
    const { api } = createFakeApi(createImageRoutes([]).routes);

    const added = await uploadImage(api, {
      file: new File(["x"], '24" monitor.jpg', { type: "image/jpeg" }),
    });

    expect(added).toMatchObject({
      _tag: "Added",
      image: { status: "published", title: '24" monitor' },
    });

    const unnamed = await uploadImage(api, {
      file: new File(["x"], ".jpg", { type: "image/jpeg" }),
    });

    expect(unnamed).toMatchObject({
      _tag: "Added",
      image: { status: "published", title: null },
    });
    expect(
      await uploadImage(api, {
        file: new File(["x"], "a.bmp", { type: "image/bmp" }),
      }),
    ).toEqual({ _tag: "Unsupported" });
  });

  test("セッションが切れていたら SessionExpired と元の失敗を返す", async () => {
    const { api } = createFakeApi({
      ...createImageRoutes([]).routes,
      "admin/images/upload": () => ({ error: "UNAUTHORIZED" }),
    });

    expect(
      await uploadImage(api, {
        file: new File(["x"], "a.jpg", { type: "image/jpeg" }),
      }),
    ).toMatchObject({
      _tag: "SessionExpired",
      error: { code: "UNAUTHORIZED" },
    });
  });

  test("server の受付が埋まっていたら Busy を返し、ほかの失敗は throw する", async () => {
    const file = new File(["x"], "a.jpg", { type: "image/jpeg" });

    expect(await uploadImage(reply("SERVICE_UNAVAILABLE"), { file })).toEqual({
      _tag: "Busy",
    });
    expect(
      uploadImage(reply("INTERNAL_SERVER_ERROR"), { file }),
    ).rejects.toMatchObject({ code: "INTERNAL_SERVER_ERROR" });
  });
});
