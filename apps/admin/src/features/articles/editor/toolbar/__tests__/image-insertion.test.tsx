import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test } from "bun:test";

import { ImageInsertion } from "../image-insertion";

import { createTestApp } from "@/testing/create-test-app";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { withAppProviders } from "@/testing/hook-wrappers";
import { SAMPLE_IMAGES } from "@/testing/sample-images";

afterEach(cleanup);

/** 見本の画像を置いた fake の server につないで、差し込みの操作を始めた状態で描く。 */
const setUp = () => {
  const library = createImageRoutes([
    { title: "変換中の空", status: "processing" },
    { title: "読めない写真", status: "unreadable" },
    ...SAMPLE_IMAGES,
  ]);

  const inserted: (readonly [id: string, caption: string])[] = [];
  const counts = { closed: 0 };

  render(
    <ImageInsertion
      isOpen
      onClose={() => {
        counts.closed += 1;
      }}
      onInsert={(image, caption) => {
        inserted.push([image.id, caption]);
      }}
    />,
    {
      wrapper: withAppProviders(
        createTestApp({ path: "/", routes: library.routes }),
      ),
    },
  );

  const ridge = library.images().find(({ title }) => title === "夕暮れの稜線");

  return { inserted, counts, ridgeId: ridge?.id };
};

const chooseRidge = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(await screen.findByRole("radio", { name: /夕暮れの稜線/v }));
  await user.click(screen.getByRole("button", { name: "選択を確定" }));
};

describe("ImageInsertion", () => {
  test("画像を選ぶと、キャプションを受け取る Dialog に替わり、入れたキャプションと画像を渡す", async () => {
    const user = userEvent.setup();
    const { inserted, ridgeId } = setUp();

    await chooseRidge(user);
    await user.type(
      await screen.findByRole("textbox", { name: /^キャプション/v }),
      "峠から見た稜線",
    );
    await user.click(screen.getByRole("button", { name: "挿入" }));

    await waitFor(() => {
      expect(inserted).toEqual([[ridgeId ?? "", "峠から見た稜線"]]);
    });
    expect(screen.queryByRole("dialog", { name: "画像を選ぶ" })).toBeNull();
  });

  test("キャプションの Dialog が開いたら、すぐに打て、Enter で挿入できる", async () => {
    const user = userEvent.setup();
    const { inserted, ridgeId } = setUp();

    await chooseRidge(user);
    await screen.findByRole("textbox", { name: /^キャプション/v });
    await user.keyboard("峠から見た稜線{Enter}");

    await waitFor(() => {
      expect(inserted).toEqual([[ridgeId ?? "", "峠から見た稜線"]]);
    });
  });

  test("公開中の画像だけを、候補に出す", async () => {
    setUp();

    await screen.findByRole("radio", { name: /夕暮れの稜線/v });

    expect(
      screen.queryAllByRole("radio", {
        name: /港の灯り|変換中の空|読めない写真/v,
      }).length,
    ).toBe(0);
  });

  test("キャプションを空のまま挿入できる", async () => {
    const user = userEvent.setup();
    const { inserted, ridgeId } = setUp();

    await chooseRidge(user);
    await user.click(await screen.findByRole("button", { name: "挿入" }));

    await waitFor(() => {
      expect(inserted).toEqual([[ridgeId ?? "", ""]]);
    });
  });

  test("画像を選ぶ画面でも、キャプションの Dialog でも、キャンセルすると差し込まずにやめる", async () => {
    const user = userEvent.setup();
    const { inserted, counts } = setUp();

    await chooseRidge(user);
    await user.click(await screen.findByRole("button", { name: "キャンセル" }));

    expect(counts.closed).toBe(1);
    expect(inserted).toEqual([]);
  });
});
