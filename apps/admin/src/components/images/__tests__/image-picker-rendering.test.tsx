import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, spyOn, test } from "bun:test";
import { Profiler } from "react";

import * as overlays from "@analemma/ui/primitives/overlays";

import * as filters from "../filters/image-filters";
import { ImagePicker } from "../image-picker";
import * as section from "../images-section";
import * as pickerBody from "../picker/image-picker-body";
import * as actions from "../picker/selection-actions";
import * as selectionStatus from "../picker/selection-status";
import * as imageTile from "../ui/image-tile";

import * as filterPopovers from "@/components/list-filters/filter-popover";
import * as orders from "@/components/list-filters/ui/list-order";
import * as tagChoices from "@/components/list-filters/ui/tag-choice";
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

const noop = () => undefined;

const setup = async (routes: FakeRoutes) => {
  const app = createTestApp({ path: "/", routes });
  await app.router.load();

  return { app, wrapper: withAppProviders(app) };
};

test("画像の選択では絞り込み欄と Modal を、絞り込みや並べ替えでは Modal・フッター・関係無い部品を再レンダリングしない", async () => {
  using dialog = spyOn(overlays, "Modal");
  using status = spyOn(selectionStatus, "SelectionStatus");
  using footerActions = spyOn(actions, "SelectionActions");
  using filterBar = spyOn(filters, "ImageFilters");
  using chip = spyOn(tagChoices, "TagChoice");
  using group = spyOn(orders, "ListOrder");
  using filterPopover = spyOn(filterPopovers, "FilterPopover");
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
      {props.href === undefined ? (
        <Tile
          alt={props.alt ?? null}
          badge={props.badge}
          choice={props.choice}
          date={props.date}
          images={props.images}
          isPending={props.isPending}
          missing={props.missing}
          singleChoice={props.singleChoice}
          title={props.title}
          untitled={props.untitled}
        />
      ) : (
        <Tile
          alt={props.alt ?? null}
          badge={props.badge}
          date={props.date}
          href={props.href}
          images={props.images}
          isPending={props.isPending}
          linkRef={props.linkRef}
          missing={props.missing}
          tagNames={props.tagNames}
          title={props.title}
          untitled={props.untitled}
        />
      )}
    </Profiler>
  ));

  const server = createImageRoutes(library);
  const { wrapper } = await setup(server.routes);
  const user = userEvent.setup();

  render(<ImagePicker mode="multiple" onClose={noop} onConfirm={noop} />, {
    wrapper,
  });

  const wave = await screen.findByRole("checkbox", { name: /波/v });
  await screen.findByRole("button", { name: "月" });

  const conditions = await screen.findByRole("button", {
    name: /^絞り込みの条件.*公開中/v,
  });

  commits.length = 0;
  dialog.mockClear();
  filterBar.mockClear();
  chip.mockClear();
  group.mockClear();
  filterPopover.mockClear();

  await user.click(wave);
  expect(screen.getByRole("status").textContent).toBe("選択中の画像 1 枚");
  expect(new Set(commits)).toEqual(new Set(["波"]));
  expect(dialog).not.toHaveBeenCalled();
  expect(filterBar).not.toHaveBeenCalled();
  expect(chip).not.toHaveBeenCalled();
  expect(group).not.toHaveBeenCalled();
  expect(filterPopover).not.toHaveBeenCalled();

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
  await waitFor(() => {
    expect(conditions.textContent).toBe("絞り込みの条件公開中 2");
  });

  expect(dialog).not.toHaveBeenCalled();
  expect(status).not.toHaveBeenCalled();
  expect(footerActions).not.toHaveBeenCalled();
  expect(chip.mock.calls.filter(([props]) => props.name === "月")).toHaveLength(
    0,
  );
  expect(group).not.toHaveBeenCalled();

  dialog.mockClear();
  status.mockClear();
  footerActions.mockClear();
  chip.mockClear();
  filterPopover.mockClear();

  await user.click(screen.getByRole("radio", { name: "撮影日時順" }));
  await screen.findByRole("radio", { name: "撮影日時順", checked: true });

  expect(dialog).not.toHaveBeenCalled();
  expect(status).not.toHaveBeenCalled();
  expect(footerActions).not.toHaveBeenCalled();
  expect(chip).not.toHaveBeenCalled();
  expect(filterPopover).not.toHaveBeenCalled();

  await user.click(screen.getByRole("button", { name: "空" }));
  await waitFor(() => {
    expect(conditions.textContent).toBe(
      "絞り込みの条件公開中 2いずれかのタグを含む",
    );
  });
  await user.click(conditions);

  const popover = await screen.findByRole("dialog", {
    name: "絞り込みの条件",
  });

  const published = await within(popover).findByRole("checkbox", {
    name: "公開中 2枚",
  });

  dialog.mockClear();
  status.mockClear();
  footerActions.mockClear();

  await user.click(published);
  await within(popover).findByRole("checkbox", {
    name: "公開中 2枚",
    checked: true,
  });
  expect(dialog).not.toHaveBeenCalled();
  expect(status).not.toHaveBeenCalled();
  expect(footerActions).not.toHaveBeenCalled();
  await user.keyboard("{Escape}");
  filterPopover.mockClear();
  await user.click(screen.getByRole("radio", { name: "アップロード順" }));
  await screen.findByRole("radio", { name: "アップロード順", checked: true });
  expect(filterPopover).not.toHaveBeenCalled();
  await user.click(conditions);

  const reopened = await screen.findByRole("dialog", {
    name: "絞り込みの条件",
  });

  const matchAll = await within(reopened).findByRole("radio", {
    name: "すべて含む 1枚",
  });

  dialog.mockClear();
  status.mockClear();
  footerActions.mockClear();

  await user.click(matchAll);
  await within(reopened).findByRole("radio", {
    name: "すべて含む 1枚",
    checked: true,
  });

  expect(dialog).not.toHaveBeenCalled();
  expect(status).not.toHaveBeenCalled();
  expect(footerActions).not.toHaveBeenCalled();
});

test("isPending や initialImage が変わっても、ImagePickerBody・ImageFilters・ImageTile を再レンダリングしない", async () => {
  using body = spyOn(pickerBody, "ImagePickerBody");
  using filterBar = spyOn(filters, "ImageFilters");
  using tiles = spyOn(imageTile, "ImageTile");

  const server = createImageRoutes(library);
  const { wrapper } = await setup(server.routes);

  const { rerender } = render(
    <ImagePicker mode="single" onClose={noop} onConfirm={noop} />,
    { wrapper },
  );

  await screen.findByRole("radio", { name: /月夜/v });
  await screen.findByRole("button", { name: "すべて" });

  body.mockClear();
  filterBar.mockClear();
  tiles.mockClear();

  rerender(
    <ImagePicker
      mode="single"
      initialImage={server.images()[2]}
      onClose={noop}
      onConfirm={noop}
    />,
  );

  expect(
    within(screen.getByRole("list", { name: "画像" })).getByRole("radio", {
      name: /月夜/v,
      checked: true,
    }),
  ).toBeDefined();
  expect(body).not.toHaveBeenCalled();
  expect(filterBar).not.toHaveBeenCalled();
  expect(tiles).not.toHaveBeenCalled();

  rerender(
    <ImagePicker
      mode="single"
      initialImage={server.images()[2]}
      isPending
      onClose={noop}
      onConfirm={noop}
    />,
  );

  expect(
    screen.getByRole("radio", { name: /月夜/v }).matches(":disabled"),
  ).toBe(true);
  expect(body).not.toHaveBeenCalled();
  expect(filterBar).not.toHaveBeenCalled();
  expect(tiles).not.toHaveBeenCalled();
});

test("Popover でタグを検索しても、Modal と画像タイルを再レンダリングしない", async () => {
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

    render(<ImagePicker mode="single" onClose={noop} onConfirm={noop} />, {
      wrapper,
    });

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
