import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, spyOn, test } from "bun:test";

import * as shot from "@/features/images/detail/logic/shot-info";
import * as assignedTags from "@/features/images/ui/tags/assigned-tag";
import * as photo from "@/features/images/ui/viewer/viewer-photo";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { renderApp } from "@/testing/render-app";
import { samplePhoto } from "@/testing/sample-photos";

afterEach(cleanup);

test("タグ名の入力では写真とそのタグ欄を描き直さず、作成に失敗しても名前を保って再試行できる", async () => {
  const tag = { id: crypto.randomUUID(), name: "森" };

  const server = createImageRoutes([
    { tags: [tag], deliveryImages: samplePhoto("morning-lake") },
  ]);

  let fail = true;
  using shotRenders = spyOn(shot, "toShotInfo");
  using photoRenders = spyOn(photo, "ViewerPhoto");
  using capsuleRenders = spyOn(assignedTags, "AssignedTag");

  const visibleCapsules = () =>
    capsuleRenders.mock.calls.filter(
      ([{ removeLabel }]) => removeLabel === "森をこの写真から外す",
    ).length;

  renderApp({
    path: `/images/${server.images()[0]?.id ?? ""}`,
    routes: {
      ...server.routes,
      "admin/imageTags/create": (input) => {
        if (fail) {
          fail = false;
          return { error: "INTERNAL_SERVER_ERROR", defined: false } as const;
        }

        return server.routes["admin/imageTags/create"](input);
      },
    },
  });
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: "タグを付ける" }));
  const search = await screen.findByRole("textbox", { name: "タグを検索" });
  const photos = photoRenders.mock.calls.length;
  const before = [photos, visibleCapsules()];
  expect(before.every((count) => count > 0)).toBe(true);
  const info = shotRenders.mock.calls.length;
  expect(info).toBeGreaterThan(0);
  await user.type(search, "朝の散歩");
  expect([photoRenders.mock.calls.length, visibleCapsules()]).toEqual(before);

  const create = screen.getByRole("button", {
    name: "「朝の散歩」を作成して付ける",
  });

  await user.click(create);
  await screen.findByText("タグを変更できませんでした。");
  expect(screen.getByDisplayValue("朝の散歩")).toBe(search);
  await user.click(create);
  await screen.findByRole("button", { name: "朝の散歩を選択から外す" });
  await waitFor(() => {
    expect(screen.getByDisplayValue("")).toBe(search);
  });
  expect([
    photoRenders.mock.calls.length,
    shotRenders.mock.calls.length,
  ]).toEqual([photos, info]);
  await user.click(
    screen.getByRole("button", { name: "朝の散歩を選択から外す" }),
  );
  await screen.findByRole("button", { name: "朝の散歩" });
  expect([
    photoRenders.mock.calls.length,
    shotRenders.mock.calls.length,
  ]).toEqual([photos, info]);
});
