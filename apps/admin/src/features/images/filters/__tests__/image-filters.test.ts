import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";

import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const shore = { id: "019b0000-0000-7000-8000-00000000000a", name: "海" };
const dusk = { id: "019b0000-0000-7000-8000-00000000000b", name: "夕景" };
const print = { id: "019b0000-0000-7000-8000-00000000000c", name: "プリント" };

test("チップには全画像の枚数、複数選んだ一致条件には各条件の枚数が付き、解除すると全件に戻る", async () => {
  const server = createImageRoutes({
    tags: [dusk, shore, print],
    images: [
      { title: "港", tags: [shore, dusk] },
      { title: "浜", tags: [shore], published: false },
      ...Array.from({ length: 50 }, () => ({ title: "夕焼け", tags: [dusk] })),
      { title: "未整理", status: "interrupted" },
    ],
  });

  renderApp({ path: "/images", routes: server.routes });
  const user = userEvent.setup();

  const all = await screen.findByRole("button", {
    name: "すべて",
    description: "53枚",
  });

  const sea = screen.getByRole("button", { name: "海", description: "2枚" });
  await user.click(sea);
  const statuses = await screen.findByLabelText("画像の状態別枚数");
  await waitFor(() => {
    expect(within(statuses).queryByText("変換失敗")).toBeNull();
  });
  await user.click(
    screen.getByRole("button", { name: "夕景", description: "51枚" }),
  );
  await screen.findByRole("radio", {
    name: "いずれかを含む",
    description: "52枚",
    checked: true,
  });
  await user.click(
    screen.getByRole("radio", { name: "すべて含む", description: "1枚" }),
  );

  const photo = await screen.findByRole("link", {
    name: /港$/v,
    description: /夕景.*海/v,
  });

  expect(photo).toBeDefined();
  await user.click(screen.getByRole("button", { name: "プリント" }));
  await screen.findByRole("heading", { name: "条件に合う画像がありません" });
  await user.click(screen.getByRole("button", { name: "絞り込みを解除" }));
  expect(document.activeElement).toBe(all);
  expect(
    await screen.findByRole("button", { name: "さらに読み込む" }),
  ).toBeDefined();
  await user.click(
    screen.getByRole("button", { name: "タグ無し", description: "1枚" }),
  );
  await screen.findByRole("link", { name: /未整理/v });
  expect(screen.queryByRole("link", { name: /港$/v })).toBeNull();
  await user.click(sea);
  await screen.findByRole("link", { name: /港$/v });
  expect(screen.queryByRole("link", { name: /未整理/v })).toBeNull();
  expect(sea.getAttribute("aria-pressed")).toBe("true");
});
