import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { Profiler } from "react";

import { ImagesSection } from "@/components/images/images-section";
import * as imageTile from "@/components/images/ui/image-tile";
import type { FakeRoutes } from "@/testing/create-fake-api";
import { createTestApp } from "@/testing/create-test-app";
import {
  createImageRoutes,
  type FakeImageSeed,
} from "@/testing/fake-routes/create-image-routes";
import { withAppProviders } from "@/testing/hook-wrappers";
import { sampleImage } from "@/testing/sample-images";

afterEach(cleanup);

const deliveryImages = sampleImage("dusk-ridge");

const IMAGES: readonly FakeImageSeed[] = [
  { title: "夕暮れの稜線", takenAt: "2025-05-01T18:42:07", deliveryImages },
  { title: "港の灯り", published: false, deliveryImages },
  { alt: "霧に包まれた湖", deliveryImages },
  { title: "変換を待つ画像" },
];

const many = (count: number): FakeImageSeed[] =>
  Array.from({ length: count }, (_, index) => ({
    title: `画像 ${String(index + 1)}`,
    deliveryImages,
  }));

const linkNames = async (): Promise<string[]> =>
  within(await screen.findByRole("list", { name: "画像" }))
    .getAllByRole("link")
    .map((link) => link.textContent);

const announced = (text: string) =>
  screen.findByText(text, undefined, { timeout: 4000 });

const profileTiles = () => {
  const commits: string[] = [];
  const Tile = imageTile.ImageTile;

  const spy = spyOn(imageTile, "ImageTile").mockImplementation((props) => (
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

  return {
    commits,
    [Symbol.dispose]: () => {
      spy.mockRestore();
    },
  };
};

const renderSection = async (
  routes: FakeRoutes,
  imageHref = (_id: string): "/page-modules" => "/page-modules",
) => {
  const app = createTestApp({ path: "/", routes });

  await app.router.load();
  render(<ImagesSection imageHref={imageHref} />, {
    wrapper: withAppProviders(app),
  });

  return app;
};

describe("ImagesSection", () => {
  test("新しく足した順に並べ、非公開・タイトルの無い画像・配信用の画像の無い画像を見分けて出す", async () => {
    await renderSection(createImageRoutes(IMAGES).routes);

    expect(await linkNames()).toEqual([
      "夕暮れの稜線2025/05/01",
      "港の灯り非公開",
      "無題",
      "表示用の画像がまだありません変換を待つ画像",
    ]);
    expect(
      screen.getByRole("link", { name: "霧に包まれた湖 無題" }),
    ).toBeDefined();
  });

  test("変換中と変換できなかった画像を見分けて出し、変換を終えたら、その画像のタイルだけを描き直す", async () => {
    const server = createImageRoutes([
      { title: "新しい画像", status: "processing" },
      { title: "壊れた画像", status: "unreadable" },
      { title: "夕暮れの稜線", deliveryImages },
    ]);

    using tiles = profileTiles();

    const app = await renderSection(server.routes);
    const names = await linkNames();

    expect(names[0]).toBe("表示用の画像を作っています新しい画像変換中");
    expect(names[1]).toBe("読み取れませんでした壊れた画像変換失敗");
    expect(names[2]).toBe("夕暮れの稜線");

    expect(tiles.commits).not.toEqual([]);
    tiles.commits.length = 0;

    await waitFor(
      () => {
        expect(app.calls).toContain("admin/images/get");
      },
      { timeout: 4000 },
    );
    expect(tiles.commits).toEqual([]);

    server.convert(server.images()[0]?.id ?? "", {
      status: "published",
      deliveryImages,
    });
    await waitFor(
      async () => {
        expect((await linkNames())[0]).toBe("新しい画像");
      },
      { timeout: 4000 },
    );

    expect(new Set(tiles.commits)).toEqual(new Set(["新しい画像"]));
  });

  test("変換を終えたことと、変換できなかったことを、読み上げに知らせる", async () => {
    const server = createImageRoutes([
      { title: "新しい画像", status: "processing" },
      { status: "processing" },
    ]);

    await renderSection(server.routes);
    await linkNames();

    const [newer, older] = server.images(); // 先に受け取った画像から、変換を終える

    server.convert(older?.id ?? "", { status: "unreadable" });
    await announced("「無題」を変換できませんでした");
    expect(screen.getByRole("status").textContent).toBe(
      "「無題」を変換できませんでした",
    );

    server.convert(newer?.id ?? "", { status: "published", deliveryImages });
    await announced("「新しい画像」の変換が終わりました");
  }, 15_000);

  test("同じ文言になる画像が続けて変換を終えても、そのたびに知らせを作り直す", async () => {
    const server = createImageRoutes([
      { status: "processing" },
      { status: "processing" },
    ]);

    await renderSection(server.routes);
    await linkNames();

    const [newer, older] = server.images();

    server.convert(older?.id ?? "", { status: "published", deliveryImages });

    const first = await announced("「無題」の変換が終わりました");

    server.convert(newer?.id ?? "", { status: "published", deliveryImages });
    await waitFor(
      () => {
        expect(first.isConnected).toBe(false);
      },
      { timeout: 4000 },
    );
    expect(screen.getByRole("status").textContent).toBe(
      "「無題」の変換が終わりました",
    );
  }, 15_000);

  test("画像が無ければ、中身の無い欄を出す", async () => {
    await renderSection(createImageRoutes([]).routes);

    expect(
      await screen.findByRole("heading", { name: "画像はまだありません" }),
    ).toBeDefined();
  });

  test("一覧を読めなければ読めなかった欄を出し、もう一度試すと取り直す", async () => {
    const server = createImageRoutes(IMAGES);
    let broken = true;

    await renderSection({
      ...server.routes,
      "admin/images/list": (input) =>
        broken
          ? { error: "INTERNAL_SERVER_ERROR", defined: false }
          : server.routes["admin/images/list"](input),
    });

    const alert = await screen.findByRole("alert", {}, { timeout: 8000 });

    expect(
      within(alert).getByRole("heading", {
        name: "画像を読み込めませんでした",
      }),
    ).toBeDefined();
    broken = false;
    await userEvent.click(screen.getByRole("button", { name: "もう一度試す" }));
    expect(await linkNames()).toHaveLength(4);
    expect(document.activeElement).toBe(
      screen.getByRole("link", { name: /夕暮れの稜線/v }),
    );
  }, 15_000);

  test("最初の再試行で画像が無ければ、空の一覧の案内に focus を移す", async () => {
    let broken = true;
    const { routes } = createImageRoutes([]);
    await renderSection({
      ...routes,
      "admin/images/list": (input) =>
        broken
          ? { error: "INTERNAL_SERVER_ERROR", defined: false }
          : routes["admin/images/list"](input),
    });

    const retry = await screen.findByRole(
      "button",
      { name: "もう一度試す" },
      { timeout: 8000 },
    );

    broken = false;
    await userEvent.click(retry);

    const empty = await screen.findByRole("region", {
      name: "画像はまだありません",
    });

    expect(document.activeElement).toBe(empty);
  }, 15_000);

  test("続きを読むと下に足して、足した最初の画像に focus を移し、最後まで読むと操作を消す", async () => {
    using tiles = profileTiles();

    await renderSection(createImageRoutes(many(55)).routes);

    expect(await linkNames()).toHaveLength(50);
    tiles.commits.length = 0;
    await userEvent.click(
      screen.getByRole("button", { name: "さらに読み込む" }),
    );
    await waitFor(async () => {
      expect(await linkNames()).toHaveLength(55);
    });
    await waitFor(() => {
      expect(document.activeElement?.textContent).toBe("画像 51");
    });
    expect(screen.queryByRole("button", { name: "さらに読み込む" })).toBeNull();
    expect(new Set(tiles.commits)).toEqual(
      new Set(["画像 51", "画像 52", "画像 53", "画像 54", "画像 55"]),
    );
  });

  test("続きを待つ間に表示済みの画像へ戻ったら、読み終えてもその画像に focus を残す", async () => {
    const gate = Promise.withResolvers<undefined>();
    const { routes } = createImageRoutes(many(55));

    await renderSection({
      ...routes,
      "admin/images/list": async (input) => {
        if (input.cursor !== undefined) await gate.promise;

        return routes["admin/images/list"](input);
      },
    });
    await userEvent.click(
      await screen.findByRole("button", { name: "さらに読み込む" }),
    );
    const previous = screen.getByRole("link", { name: "画像 50" });
    previous.focus();
    gate.resolve(undefined);
    await screen.findByRole("link", { name: "画像 51" });
    expect(document.activeElement).toBe(previous);
  });

  test("続きを押す前に残りが削除されていたら、表示済みの最後の画像に focus を移す", async () => {
    const server = createImageRoutes(many(51));
    await renderSection(server.routes);
    expect(await linkNames()).toHaveLength(50);
    const last = server.images().at(-1);

    if (last === undefined) throw new Error("画像がありません");

    server.routes["admin/images/delete"]({ id: last.id });
    await userEvent.click(
      screen.getByRole("button", { name: "さらに読み込む" }),
    );
    await waitFor(() => {
      expect(document.activeElement?.textContent).toBe("画像 50");
    });
  });

  test("続きを読めなければ50枚を残し、通信が戻れば残りを読んで最初の新しい画像に focus を移す", async () => {
    const { routes } = createImageRoutes(many(55));
    let broken = true;
    await renderSection({
      ...routes,
      "admin/images/list": (input) =>
        broken && input.cursor !== undefined
          ? { error: "INTERNAL_SERVER_ERROR", defined: false }
          : routes["admin/images/list"](input),
    });

    expect(await linkNames()).toHaveLength(50);
    await userEvent.click(
      screen.getByRole("button", { name: "さらに読み込む" }),
    );

    const alert = await screen.findByRole("alert", {}, { timeout: 8000 });

    expect(
      within(alert).getByRole("heading", {
        name: "続きの画像を読み込めませんでした",
      }),
    ).toBeDefined();
    expect(await linkNames()).toHaveLength(50);
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "もう一度試す" }),
    );
    broken = false;
    await userEvent.click(screen.getByRole("button", { name: "もう一度試す" }));
    await waitFor(async () => {
      expect(await linkNames()).toHaveLength(55);
    });
    expect(document.activeElement?.textContent).toBe("画像 51");
  }, 15_000);
});
