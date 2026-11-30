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
      { title: "夕焼け", tags: [dusk, print] },
      ...Array.from({ length: 49 }, () => ({ title: "夕焼け", tags: [dusk] })),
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

  const image = await screen.findByRole("link", {
    name: /港$/v,
    description: /夕景.*海/v,
  });

  expect(image).toBeDefined();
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

test("タグを個別に外す間は一致条件を保ち、解除またはタグ無しを選ぶと「いずれかを含む」に戻る", async () => {
  const server = createImageRoutes({
    tags: [shore, dusk],
    images: [{ tags: [shore, dusk] }, { tags: [dusk] }, {}],
  });

  renderApp({ path: "/images", routes: server.routes });
  const user = userEvent.setup();
  const sea = await screen.findByRole("button", { name: shore.name });
  const evening = screen.getByRole("button", { name: dusk.name });
  await user.click(sea);
  await user.click(evening);
  await user.click(await screen.findByRole("radio", { name: "すべて含む" }));
  await user.click(evening);
  expect(screen.queryByRole("radio", { name: "すべて含む" })).toBeNull();
  await user.click(evening);
  await screen.findByRole("radio", { name: "すべて含む", checked: true });

  for (const name of ["絞り込みを解除", "タグ無し", "すべて"]) {
    await user.click(screen.getByRole("button", { name }));
    await user.click(sea);
    await user.click(evening);
    await screen.findByRole("radio", { name: "いずれかを含む", checked: true });
    await user.click(screen.getByRole("radio", { name: "すべて含む" }));
  }
});

test("画像が付いていないタグは絞り込みに出さず、選んでいる間だけ外せるように残す", async () => {
  const server = createImageRoutes({
    tags: [shore, dusk, print],
    images: [{ title: "港", tags: [shore] }],
  });

  const tags = encodeURIComponent(JSON.stringify([print.id]));
  renderApp({ path: `/images?tags=${tags}`, routes: server.routes });
  const user = userEvent.setup();
  await screen.findByRole("heading", { name: "条件に合う画像がありません" });

  const chip = await screen.findByRole("button", {
    name: print.name,
    pressed: true,
  });

  expect(screen.queryByRole("button", { name: dusk.name })).toBeNull();
  await user.click(chip);
  await screen.findByRole("link", { name: /港$/v });
  expect(screen.getByRole("button", { name: shore.name })).toBeDefined();
  expect(screen.queryByRole("button", { name: print.name })).toBeNull();
});

test("選んでいる画像の付いていないタグをキーボードで外してチップが消えるときは「すべて」に、残るタグのチップは自分に focus を保つ", async () => {
  const server = createImageRoutes({
    tags: [shore, dusk, print],
    images: [{ title: "港", tags: [shore, dusk] }],
  });

  const tags = encodeURIComponent(JSON.stringify([print.id, shore.id]));
  renderApp({ path: `/images?tags=${tags}`, routes: server.routes });
  const user = userEvent.setup();

  const unused = await screen.findByRole("button", {
    name: print.name,
    pressed: true,
  });

  unused.focus();
  await user.keyboard("{Enter}");

  await waitFor(() => {
    expect(screen.queryByRole("button", { name: print.name })).toBeNull();
  });

  expect(document.activeElement).toBe(
    screen.getByRole("button", { name: "すべて" }),
  );

  const used = screen.getByRole("button", { name: shore.name, pressed: true });
  used.focus();
  await user.keyboard("{Enter}");
  await screen.findByRole("button", { name: shore.name, pressed: false });
  expect(document.activeElement).toBe(used);
});
