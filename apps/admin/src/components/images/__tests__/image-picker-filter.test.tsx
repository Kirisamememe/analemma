import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, mock, spyOn, test } from "bun:test";
import { Profiler } from "react";

import * as overlays from "@analemma/ui/primitives/overlays";

import * as filters from "../filters/image-filters";
import { ImagePicker } from "../image-picker";
import * as section from "../images-section";
import * as actions from "../picker/selection-actions";
import * as selectionStatus from "../picker/selection-status";
import * as statuses from "../ui/image-status-counts";
import * as imageTile from "../ui/image-tile";
import * as tileBodies from "../ui/image-tile-body";
import * as choices from "../ui/tags/library-choices";
import * as tagChoices from "../ui/tags/tag-choice";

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
      tags: [sea, sky],
      deliveryImages: sampleImage("night-harbor"),
    },
    { title: "波", tags: [sea] },
    { title: "月夜", tags: [moon] },
    { title: "未整理" },
  ],
};

const setup = async (routes: FakeRoutes) => {
  const app = createTestApp({ path: "/", routes });
  await app.router.load();

  return { app, wrapper: withAppProviders(app) };
};

test("タグの絞り込み・一致条件・並び替え・空結果からの解除を Dialog 内で操作できる", async () => {
  const server = createImageRoutes(library);
  const { wrapper } = await setup(server.routes);
  const user = userEvent.setup();

  render(
    <ImagePicker
      mode="single"
      onClose={() => undefined}
      onConfirm={() => undefined}
    />,
    { wrapper },
  );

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
  await screen.findByRole("radio", {
    name: "いずれかを含む",
    description: "2枚",
    checked: true,
  });
  await user.click(
    screen.getByRole("radio", { name: "すべて含む", description: "1枚" }),
  );
  await waitFor(() => {
    expect(screen.queryByRole("radio", { name: /波/v })).toBeNull();
  });
  expect(screen.getByRole("radio", { name: /水平線/v })).toBeDefined();

  await user.click(screen.getByRole("button", { name: "月" }));
  await screen.findByRole("heading", { name: "条件に合う画像がありません" });

  await user.click(screen.getByRole("radio", { name: "タイトル順" }));
  await screen.findByRole("radio", { name: "タイトル順", checked: true });

  await user.click(screen.getByRole("button", { name: "すべての画像を表示" }));
  expect(document.activeElement).toBe(all);

  const list = await screen.findByRole("list", { name: "画像" });

  await waitFor(() => {
    expect(within(list).getAllByRole("radio")).toHaveLength(4);
  });
  expect(
    screen.getByRole("radio", { name: "タイトル順", checked: true }),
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
      onClose={() => undefined}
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
    <ImagePicker
      mode="multiple"
      onClose={() => undefined}
      onConfirm={confirmMultiple}
    />,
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

test("同じ並び順でタグを絞る間は該当する画像を仮表示し、内容が変わらなければ中身を描き直さない", async () => {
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

  render(
    <ImagePicker
      mode="single"
      onClose={() => undefined}
      onConfirm={() => undefined}
    />,
    { wrapper },
  );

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

test("画像の選択では絞り込み欄と Modal を、絞り込みや並び替えでは Modal・フッター・関係無い部品を描き直さない", async () => {
  using dialog = spyOn(overlays, "Modal");
  using status = spyOn(selectionStatus, "SelectionStatus");
  using footerActions = spyOn(actions, "SelectionActions");
  using filterBar = spyOn(filters, "ImageFilters");
  using chip = spyOn(tagChoices, "TagChoice");
  using group = spyOn(choices, "LibraryChoices");
  using statusCounts = spyOn(statuses, "ImageStatusCounts");
  using gallery = spyOn(section, "ImagesSection");

  const commits: string[] = [];
  const Tile = imageTile.ImageTile;
  using tiles = spyOn(imageTile, "ImageTile").mockImplementation((props) => (
    <Profiler
      id={props.title ?? ""}
      onRender={(id) => {
        commits.push(id);
      }}
    >
      <Tile
        alt={props.alt ?? null}
        badge={props.badge}
        badgeTone={props.badgeTone}
        choice={props.choice}
        date={props.date}
        href={props.href}
        images={props.images}
        isPending={props.isPending}
        linkRef={props.linkRef}
        missing={props.missing}
        singleChoice={props.singleChoice}
        title={props.title}
        untitled={props.untitled}
      />
    </Profiler>
  ));

  const server = createImageRoutes(library);
  const { wrapper } = await setup(server.routes);
  const user = userEvent.setup();

  render(
    <ImagePicker
      mode="multiple"
      onClose={() => undefined}
      onConfirm={() => undefined}
    />,
    { wrapper },
  );

  const wave = await screen.findByRole("checkbox", { name: /波/v });
  await screen.findByRole("button", { name: "月" });
  await screen.findByLabelText("画像の状態別枚数");

  commits.length = 0;
  dialog.mockClear();
  filterBar.mockClear();
  chip.mockClear();
  group.mockClear();
  statusCounts.mockClear();

  await user.click(wave);
  expect(screen.getByRole("status").textContent).toBe("選択中の画像 1 枚");
  expect(commits).toEqual(["波"]);
  expect(dialog).not.toHaveBeenCalled();
  expect(filterBar).not.toHaveBeenCalled();
  expect(chip).not.toHaveBeenCalled();
  expect(group).not.toHaveBeenCalled();
  expect(statusCounts).not.toHaveBeenCalled();

  gallery.mockClear();
  tiles.mockClear();
  await user.click(screen.getByRole("button", { name: "すべて" }));
  expect(gallery).not.toHaveBeenCalled();
  expect(tiles).not.toHaveBeenCalled();

  dialog.mockClear();
  status.mockClear();
  footerActions.mockClear();
  chip.mockClear();
  group.mockClear();

  await user.click(screen.getByRole("button", { name: "海" }));
  await screen.findByRole("button", { name: "海", pressed: true });
  await screen.findByText("2", { selector: "dd" });

  expect(dialog).not.toHaveBeenCalled();
  expect(status).not.toHaveBeenCalled();
  expect(footerActions).not.toHaveBeenCalled();
  expect(chip.mock.calls.filter(([props]) => props.name === "月")).toHaveLength(
    0,
  );
  expect(
    group.mock.calls.filter(([props]) => props.variant === "order"),
  ).toHaveLength(0);

  dialog.mockClear();
  status.mockClear();
  footerActions.mockClear();
  chip.mockClear();
  statusCounts.mockClear();

  await user.click(screen.getByRole("radio", { name: "タイトル順" }));
  await screen.findByRole("radio", { name: "タイトル順", checked: true });

  expect(dialog).not.toHaveBeenCalled();
  expect(status).not.toHaveBeenCalled();
  expect(footerActions).not.toHaveBeenCalled();
  expect(chip).not.toHaveBeenCalled();
  expect(statusCounts).not.toHaveBeenCalled();
});

test("Popover でタグを検索しても、Modal と画像タイルを描き直さない", async () => {
  let width = 1800;
  using dialog = spyOn(overlays, "Modal");
  using tile = spyOn(imageTile, "ImageTile");
  using rect = spyOn(
    HTMLElement.prototype,
    "getBoundingClientRect",
  ).mockImplementation(function (this: HTMLElement) {
    if (this.getAttribute("aria-label") === "タグで絞り込み") {
      return new DOMRect(0, 0, width, 32);
    }

    return new DOMRect(0, 0, 70, 32);
  });

  let measure: (() => void) | undefined;
  const Observer = globalThis.ResizeObserver;

  globalThis.ResizeObserver = class extends Observer {
    constructor(callback: ResizeObserverCallback) {
      super(callback);
      const original = this.observe.bind(this);
      this.observe = (element, options) => {
        if (element.getAttribute("aria-label") === "タグで絞り込み") {
          measure = () => {
            callback([], this);
          };
        }

        original(element, options);
      };
    }
  };

  try {
    const tags = Array.from({ length: 9 }, (_, index) => ({
      name: `山${index}`,
      id: `019b0000-0000-7000-8000-00000000001${index}`,
    }));

    const server = createImageRoutes({
      tags,
      images: [{ title: "山の朝", tags }],
    });

    const { wrapper } = await setup(server.routes);
    const user = userEvent.setup();

    render(
      <ImagePicker
        mode="single"
        onClose={() => undefined}
        onConfirm={() => undefined}
      />,
      { wrapper },
    );

    await screen.findByRole("radio", { name: /山の朝/v });
    await screen.findByRole("button", { name: "山8" });

    const tilesBefore = tile.mock.calls.length;
    dialog.mockClear();

    act(() => {
      width = 200;
      measure?.();
    });

    await user.click(
      await screen.findByRole("button", { name: "その他のタグ" }),
    );
    await user.type(
      await screen.findByRole("textbox", { name: "タグを検索" }),
      "山8",
    );

    expect(screen.getByRole("button", { name: "山8" })).toBeDefined();
    expect(tile.mock.calls.length).toBe(tilesBefore);
    expect(dialog).not.toHaveBeenCalled();
  } finally {
    globalThis.ResizeObserver = Observer;
  }
});
