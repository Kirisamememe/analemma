import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, mock, spyOn, test } from "bun:test";

import { ImagePicker } from "../image-picker";
import * as tileBodies from "../ui/image-tile-body";

import type { FakeRoutes } from "@/testing/create-fake-api";
import { createTestApp } from "@/testing/create-test-app";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { withAppProviders } from "@/testing/hook-wrappers";
import { sampleImage } from "@/testing/sample-images";

afterEach(cleanup);

const sea = { id: "019b0000-0000-7000-8000-00000000000a", name: "海" };
const sky = { id: "019b0000-0000-7000-8000-00000000000b", name: "空" };
const moon = { id: "019b0000-0000-7000-8000-00000000000c", name: "月" };

const library = {
  tags: [sea, sky, moon],
  images: [
    {
      title: "水平線",
      takenAt: "2025-05-02T10:00:00",
      tags: [sea, sky],
      deliveryImages: sampleImage("night-harbor"),
    },
    { title: "波", takenAt: "2025-05-01T10:00:00", tags: [sea] },
    { title: "月夜", takenAt: "2025-05-03T10:00:00", tags: [moon] },
    { title: "未整理" },
  ],
};

const noop = () => undefined;

const setup = async (routes: FakeRoutes) => {
  const app = createTestApp({ path: "/", routes });
  await app.router.load();

  return { app, wrapper: withAppProviders(app) };
};

test("タグの絞り込み・一致条件・並べ替え・空結果からの解除を Dialog 内で操作できる", async () => {
  const server = createImageRoutes(library);
  const { wrapper } = await setup(server.routes);
  const user = userEvent.setup();

  render(<ImagePicker mode="single" onClose={noop} onConfirm={noop} />, {
    wrapper,
  });

  const all = await screen.findByRole("button", {
    name: "すべて",
    description: "4枚",
  });

  await user.click(screen.getByRole("button", { name: "海" }));
  await waitFor(() => {
    expect(screen.queryByRole("radio", { name: /月夜/v })).toBeNull();
  });
  expect(screen.getByRole("radio", { name: /水平線/v })).toBeDefined();
  expect(screen.getByRole("radio", { name: /波/v })).toBeDefined();

  await user.click(screen.getByRole("button", { name: "空" }));
  await user.click(
    await screen.findByRole("button", {
      name: /^絞り込みの条件.*タグを含む$/v,
    }),
  );

  const conditions = await screen.findByRole("dialog", {
    name: "絞り込みの条件",
  });

  await within(conditions).findByRole("radio", {
    name: "いずれかを含む 2枚",
    checked: true,
  });
  await user.click(
    within(conditions).getByRole("radio", { name: "すべて含む 1枚" }),
  );
  await user.keyboard("{Escape}");
  await waitFor(() => {
    expect(screen.queryByRole("radio", { name: /波/v })).toBeNull();
  });
  expect(screen.getByRole("radio", { name: /水平線/v })).toBeDefined();

  await user.click(screen.getByRole("button", { name: "月" }));
  await screen.findByRole("heading", { name: "条件に合う画像がありません" });

  await user.click(screen.getByRole("radio", { name: "撮影日時順" }));
  await screen.findByRole("radio", { name: "撮影日時順", checked: true });

  await user.click(screen.getByRole("button", { name: "すべての画像を表示" }));
  expect(document.activeElement).toBe(all);

  const list = await screen.findByRole("list", { name: "画像" });

  await waitFor(() => {
    expect(
      within(list)
        .getAllByRole("listitem")
        .map((item) =>
          item.textContent.replace("表示用の画像がまだありません", ""),
        ),
    ).toEqual(["月夜2025/05/03", "水平線2025/05/02", "波2025/05/01", "未整理"]);
  });
  expect(
    screen.getByRole("radio", { name: "撮影日時順", checked: true }),
  ).toBeDefined();

  await user.click(
    screen.getByRole("button", { name: "タグ無し", description: "1枚" }),
  );
  await waitFor(() => {
    expect(within(list).getAllByRole("radio")).toHaveLength(1);
  });
  expect(screen.getByRole("radio", { name: /未整理/v })).toBeDefined();
});

test("絞り込みを切り替えても選択中の画像を保ち、1枚・複数枚のどちらでも確定できる", async () => {
  const server = createImageRoutes(library);
  const { wrapper } = await setup(server.routes);
  const user = userEvent.setup();
  const confirmSingle = mock((_value: unknown): void => undefined);

  const { unmount } = render(
    <ImagePicker
      mode="single"
      initialImage={server.images()[2]}
      onClose={noop}
      onConfirm={confirmSingle}
    />,
    { wrapper },
  );

  await screen.findByRole("radio", { name: /月夜/v, checked: true });
  await user.click(await screen.findByRole("button", { name: "海" }));
  await waitFor(() => {
    expect(screen.queryByRole("radio", { name: /月夜/v })).toBeNull();
  });
  expect(screen.getByRole("status").textContent).toBe("月夜");
  await user.click(screen.getByRole("button", { name: "選択を確定" }));
  expect(confirmSingle).toHaveBeenCalledWith(server.images()[2]);

  unmount();

  const confirmMultiple = mock((_value: unknown): void => undefined);

  render(
    <ImagePicker mode="multiple" onClose={noop} onConfirm={confirmMultiple} />,
    { wrapper },
  );

  await user.click(await screen.findByRole("checkbox", { name: /月夜/v }));
  await user.click(await screen.findByRole("button", { name: "海" }));
  await waitFor(() => {
    expect(screen.queryByRole("checkbox", { name: /月夜/v })).toBeNull();
  });
  await user.click(screen.getByRole("checkbox", { name: /波/v }));
  expect(screen.getByRole("status").textContent).toBe("選択中の画像 2 枚");
  await user.click(screen.getByRole("button", { name: "選択を確定" }));
  expect(confirmMultiple).toHaveBeenCalledWith([
    server.images()[2],
    server.images()[1],
  ]);
});

test("同じ並び順でタグを絞る間は該当する画像を仮表示し、内容が変わらなければ中身を再レンダリングしない", async () => {
  using body = spyOn(tileBodies, "ImageTileBody");
  const server = createImageRoutes(library);
  const gate = Promise.withResolvers<undefined>();

  const { wrapper } = await setup({
    ...server.routes,
    "admin/images/list": async (input) => {
      if (input.tags !== undefined) await gate.promise;

      return server.routes["admin/images/list"](input);
    },
  });

  const user = userEvent.setup();

  render(<ImagePicker mode="single" onClose={noop} onConfirm={noop} />, {
    wrapper,
  });

  const horizon = await screen.findByRole("radio", { name: /水平線/v });
  await screen.findByRole("button", { name: "海" });

  const horizonRenders = () =>
    body.mock.calls.filter(([props]) => props.title === "水平線").length;

  const before = horizonRenders();
  expect(before).toBeGreaterThan(0);

  await user.click(screen.getByRole("button", { name: "海" }));
  await screen.findByRole("list", { name: "画像", busy: true });
  expect(screen.getByRole("radio", { name: /水平線/v })).toBe(horizon);
  expect(horizonRenders()).toBe(before);

  gate.resolve(undefined);
  await screen.findByRole("list", { name: "画像", busy: false });
  expect(screen.getByRole("radio", { name: /水平線/v })).toBe(horizon);
  expect(horizonRenders()).toBe(before);
});

test("Dialog で変換失敗の両方の理由に絞り込み、一覧の URL を変えずに解除できる", async () => {
  const server = createImageRoutes([
    { title: "港" },
    { title: "山", status: "unreadable" },
    { title: "川", status: "interrupted" },
  ]);

  const { app, wrapper } = await setup(server.routes);
  const user = userEvent.setup();
  render(<ImagePicker mode="single" onClose={noop} onConfirm={noop} />, {
    wrapper,
  });
  const all = await screen.findByRole("button", { name: "すべて" });
  const opener = screen.getByRole("button", { name: /^絞り込みの条件/v });
  await user.click(opener);
  await user.click(
    await screen.findByRole("checkbox", { name: "変換失敗 2枚" }),
  );
  await user.keyboard("{Escape}");
  const list = await screen.findByRole("list", { name: "画像", busy: false });
  expect(within(list).getAllByRole("radio")).toHaveLength(2);
  expect(within(list).queryByRole("radio", { name: /港/v })).toBeNull();
  expect(app.history.location.search).toBe("");
  await user.click(opener);
  await user.click(
    await screen.findByRole("button", { name: "絞り込みを解除" }),
  );
  await screen.findByRole("radio", { name: /港/v });
  expect(document.activeElement).toBe(all);
});

test("非公開を除く Dialog では、一覧・枚数・タグ・状態の候補のどれにも非公開の画像を出さない", async () => {
  const server = createImageRoutes({
    tags: [sea, moon],
    images: [
      { title: "水平線", tags: [sea] },
      { title: "波", tags: [sea], published: false },
      { title: "月夜", tags: [moon], published: false },
      { title: "変換中の空", status: "processing" },
    ],
  });

  const { wrapper } = await setup(server.routes);
  const user = userEvent.setup();

  render(
    <ImagePicker
      scope={{ excludesUnpublished: true }}
      mode="single"
      onClose={noop}
      onConfirm={noop}
    />,
    { wrapper },
  );

  await screen.findByRole("button", { name: "すべて", description: "2枚" });

  expect(screen.queryAllByRole("radio", { name: /波|月夜/v }).length).toBe(0);
  expect(screen.getByRole("radio", { name: /水平線/v })).toBeDefined();
  expect(screen.getByRole("radio", { name: /変換中の空/v })).toBeDefined();
  expect(
    screen.getByRole("button", { name: "海", description: "1枚" }),
  ).toBeDefined();
  expect(screen.queryAllByRole("button", { name: "月" }).length).toBe(0);

  await user.click(screen.getByRole("button", { name: /^絞り込みの条件/v }));

  const conditions = await screen.findByRole("dialog", {
    name: "絞り込みの条件",
  });

  expect(
    within(conditions).getByRole("checkbox", { name: /公開中/v }),
  ).toBeDefined();
  expect(
    within(conditions).queryAllByRole("checkbox", { name: /非公開/v }).length,
  ).toBe(0);
});

test("非公開を除くと選べる画像が無いとき、呼び出し元の案内を出す", async () => {
  const server = createImageRoutes([{ title: "波", published: false }]);
  const { wrapper } = await setup(server.routes);

  render(
    <ImagePicker
      scope={{ excludesUnpublished: true }}
      emptyMessage={{ title: "選べません", description: "公開してください" }}
      mode="single"
      onClose={noop}
      onConfirm={noop}
    />,
    { wrapper },
  );

  expect(await screen.findByText("選べません")).toBeDefined();
  expect(screen.getByText("公開してください")).toBeDefined();
});
