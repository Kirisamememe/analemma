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

import { IMAGE_PICKER_KEY } from "@/queries/images-query";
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

test("公開中の画像だけを並べ、枚数とタグごとの枚数もそれに合わせ、状態の絞り込みは出さない", async () => {
  const server = createImageRoutes({
    tags: [sea, moon],
    images: [
      { title: "水平線", tags: [sea] },
      { title: "波", tags: [sea], published: false },
      { title: "月夜", tags: [moon], status: "unreadable" },
      { title: "空", tags: [sea], status: "processing" },
      { title: "霧", status: "interrupted" },
    ],
  });

  const { wrapper } = await setup(server.routes);
  const user = userEvent.setup();

  render(<ImagePicker mode="single" onClose={noop} onConfirm={noop} />, {
    wrapper,
  });

  await screen.findByRole("button", { name: "すべて", description: "1枚" });

  expect(
    screen.getByRole("button", { name: "海", description: "1枚" }),
  ).toBeDefined();
  expect(screen.queryByRole("button", { name: "月" })).toBeNull();

  const list = screen.getByRole("list", { name: "画像" });
  expect(within(list).getAllByRole("radio")).toHaveLength(1);
  expect(within(list).getByRole("radio", { name: /水平線/v })).toBeDefined();

  await user.click(screen.getByRole("button", { name: "海" }));
  await screen.findByRole("list", { name: "画像", busy: false });
  expect(screen.queryByRole("button", { name: /^絞り込みの条件/v })).toBeNull();
});

test("2つ目のタグを選ぶと、枚数を待たずに、一致条件をボタンに出す", async () => {
  const server = createImageRoutes(library);
  const gate = Promise.withResolvers<undefined>();

  const { wrapper } = await setup({
    ...server.routes,
    "admin/images/counts": async (input) => {
      if (input.tags?.length === 2) await gate.promise;

      return server.routes["admin/images/counts"](input);
    },
  });

  const user = userEvent.setup();

  render(<ImagePicker mode="single" onClose={noop} onConfirm={noop} />, {
    wrapper,
  });

  await user.click(await screen.findByRole("button", { name: "海" }));
  await user.click(screen.getByRole("button", { name: "空" }));

  await screen.findByRole("button", {
    name: /^絞り込みの条件.*いずれかのタグを含む$/v,
  });
  gate.resolve(undefined);
});

test("開いた後に変換を終えた画像は、次に開いたときに、一覧にも枚数にも出る", async () => {
  const server = createImageRoutes([
    { title: "港" },
    { title: "空", status: "processing" },
  ]);

  const { wrapper } = await setup(server.routes);
  const picker = <ImagePicker mode="single" onClose={noop} onConfirm={noop} />;
  const { unmount } = render(picker, { wrapper });
  await screen.findByRole("button", { name: "すべて", description: "1枚" });
  expect(screen.queryByRole("radio", { name: /空/v })).toBeNull();
  unmount();

  server.convert(server.images()[1]?.id ?? "", { status: "published" });
  render(picker, { wrapper });

  await screen.findByRole("radio", { name: /空/v });
  await screen.findByRole("button", { name: "すべて", description: "2枚" });
});

test("前に開いたときのタグの枚数は、次に開いたときに出さない", async () => {
  const server = createImageRoutes({
    tags: [sea],
    images: [
      { title: "港", tags: [sea] },
      { title: "波", tags: [sea], status: "processing" },
    ],
  });

  const gate = Promise.withResolvers<undefined>();
  let isReopened = false;

  const { app, wrapper } = await setup({
    ...server.routes,
    "admin/images/counts": async (input) => {
      if (isReopened) await gate.promise;

      return server.routes["admin/images/counts"](input);
    },
  });

  const picker = <ImagePicker mode="single" onClose={noop} onConfirm={noop} />;
  const { unmount } = render(picker, { wrapper });
  await screen.findByRole("button", { name: "海", description: "1枚" });
  unmount();
  await waitFor(() => {
    expect(
      app.queryClient.getQueriesData({ queryKey: IMAGE_PICKER_KEY }),
    ).toEqual([]);
  });

  server.convert(server.images()[1]?.id ?? "", { status: "published" });
  isReopened = true;
  render(picker, { wrapper });

  await screen.findByRole("radio", { name: /波/v });
  expect(screen.queryByRole("button", { name: "海" })).toBeNull();

  gate.resolve(undefined);
  await screen.findByRole("button", { name: "海", description: "2枚" });
});

test("公開中の画像が1枚も無ければ、選べるのは公開中の画像だけだと伝える", async () => {
  const server = createImageRoutes([{ title: "波", published: false }]);
  const { wrapper } = await setup(server.routes);

  render(<ImagePicker mode="single" onClose={noop} onConfirm={noop} />, {
    wrapper,
  });

  expect(
    await screen.findByText("選べるのは、公開中の画像だけです"),
  ).toBeDefined();
});
