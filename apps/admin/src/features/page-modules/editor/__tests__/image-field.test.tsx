import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, spyOn, test } from "bun:test";
import { Profiler } from "react";

import { fieldDefinitions, type PageModuleContent } from "@analemma/contract";
import * as inputs from "@analemma/ui/primitives/form-fields";

import * as groups from "../../ui/content-group";
import * as repeatItemCards from "../../ui/repeat/repeat-item-card";
import { ContentImageField } from "../content-image-field";

import { useAppForm } from "@/components/forms";
import { createTestApp } from "@/testing/create-test-app";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";
import { withAppProviders } from "@/testing/hook-wrappers";
import { kind, page } from "@/testing/page-module-samples";
import { renderApp } from "@/testing/render-app";
import { SAMPLE_IMAGES } from "@/testing/sample-images";

afterEach(cleanup);

// --------------------
// 編集画面の見本と操作
// --------------------

const library = createImageRoutes(SAMPLE_IMAGES);
const portrait = { type: "image", key: "portrait", label: "肖像" };

const fields = fieldDefinitions.parse([
  { type: "text", key: "caption", label: "説明" },
  {
    type: "group",
    key: "profile",
    label: "紹介",
    optional: true,
    fields: [
      portrait,
      { type: "text", key: "note", label: "補足", optional: true },
    ],
  },
  {
    type: "repeat",
    key: "rows",
    label: "行",
    fields: [{ ...portrait, optional: true }],
  },
]);

const missing = "019affff-0000-7000-8000-0000000000ff";

const imageId = (title: string) => {
  const found = library.images().find((image) => image.title === title);

  if (found === undefined) throw new Error(title);

  return found.id;
};

const content = {
  caption: "画像",
  profile: { note: "画像" },
  rows: [{ portrait: imageId("港の灯り") }, { portrait: missing }],
};

const edit = (saved: PageModuleContent = content, definitions = fields) => {
  const server = createPageModuleRoutes({
    kinds: [{ name: kind.name, label: kind.label, fields: definitions }],
    pageModules: [{ ...page, content: saved }],
  });

  const [stored] = server.pageModules();

  if (stored === undefined) throw new Error("ページモジュールがありません");

  renderApp({
    path: "/page-modules/" + stored.id,
    routes: { ...library.routes, ...server.routes },
  });

  return server;
};

const button = (name: string) => screen.getByRole("button", { name });

const save = async () => {
  const [saveButton] = screen.getAllByRole("button", { name: "保存" });

  if (saveButton === undefined) throw new Error("保存のボタンがありません");

  await userEvent.click(saveButton);
};

const pickRidge = async (
  trigger: HTMLElement,
  action: "選択を確定" | "キャンセル",
) => {
  await userEvent.click(trigger);
  await userEvent.click(
    await screen.findByRole("radio", { name: /夕暮れの稜線/v }),
  );
  await userEvent.click(button(action));
};

// --------------------
// 画像の操作と保存
// --------------------

test.each(["group の未入力", "必須の誤り", "repeat の画像"])(
  "%sで画像を選んでも、ほかの入力欄と要素は描き直さない",
  async (scenario) => {
    const counts = new Map<string, number>();

    const count = (id: string) => {
      counts.set(id, (counts.get(id) ?? 0) + 1);
    };

    const { TextField } = inputs;
    using textFields = spyOn(inputs, "TextField").mockImplementation(
      (props) => (
        <Profiler id={props.label} onRender={count}>
          {TextField(props)}
        </Profiler>
      ),
    );
    const { ContentGroup } = groups;
    using rows = spyOn(groups, "ContentGroup").mockImplementation((props) => (
      <Profiler id={props.label} onRender={count}>
        {ContentGroup(props)}
      </Profiler>
    ));
    const { RepeatItemCard } = repeatItemCards;
    using itemCards = spyOn(
      repeatItemCards,
      "RepeatItemCard",
    ).mockImplementation((props) => (
      <Profiler id={props.label} onRender={count}>
        {RepeatItemCard(props)}
      </Profiler>
    ));
    edit();
    await screen.findByText("画像がありません");
    await screen.findByText("港の灯り");

    const target = scenario === "repeat の画像" ? "行 2" : "紹介";
    const section = within(screen.getByRole("group", { name: target }));

    const action =
      scenario === "repeat の画像" ? "差し替える" : "画像一覧から選ぶ";

    const trigger = button(`${action}（${target} / 肖像）`);

    if (scenario === "必須の誤り") {
      const fieldset = section.getByRole("group", { name: /肖像/v });
      using scroll = spyOn(fieldset, "scrollIntoView");
      await save();
      expect(section.getByText("必須")).toBeDefined();
      await section.findByRole("button", {
        name: "画像一覧から選ぶ（紹介 / 肖像）",
        description: "入力してください。",
      });
      await waitFor(() => {
        expect(document.activeElement).toBe(trigger);
        expect(scroll).toHaveBeenCalled();
      });
    }

    const siblings = () =>
      ["説明", "slug", "タイトル", "紹介", "行 1", "行 2"]
        .filter((label) => label !== target)
        .map((label) => counts.get(label) ?? 0);

    const before = siblings();
    expect(before.every((n) => n > 0)).toBe(true);
    const targetBefore = counts.get(target) ?? 0;
    await pickRidge(trigger, "選択を確定");
    await screen.findByText("夕暮れの稜線");
    expect(counts.get(target) ?? 0).toBeGreaterThan(targetBefore);
    expect(siblings()).toEqual(before);

    if (scenario === "必須の誤り") {
      expect(section.queryByText("入力してください。")).toBeNull();
      expect(section.queryByRole("button", { name: /外す/v })).toBeNull();
    }

    await userEvent.click(
      screen.getByRole("link", { name: "ページモジュールの一覧" }),
    );
    await screen.findByRole("dialog", { name: "保存していない変更があります" });
  },
);

test("表紙の差し替えを取り消すと、次に開いたときも保存した表紙が選択される", async () => {
  const saved = { cover: imageId("夕暮れの稜線") };

  const server = edit(
    saved,
    fieldDefinitions.parse([{ type: "image", key: "cover", label: "表紙" }]),
  );

  await screen.findByRole("img", { name: /夕日の残る空/v });
  const replace = screen.getByRole("button", { name: "差し替える（表紙）" });

  await userEvent.click(replace);
  const ridge = { name: /夕暮れの稜線/v, checked: true };
  await screen.findByRole("radio", ridge);
  await userEvent.click(screen.getByRole("radio", { name: /細い路地/v }));
  expect(
    screen.getByRole("radio", { name: /細い路地/v, checked: true }),
  ).toBeDefined();
  await userEvent.click(button("キャンセル"));
  await userEvent.click(replace);
  await screen.findByRole("radio", ridge);
  await userEvent.click(button("キャンセル"));
  await save();
  await screen.findByText("ページモジュールを更新しました。");
  expect(server.pageModules()[0]?.content).toEqual(saved);
});

test("非公開と削除済みの画像を保って保存でき、取り替え・取り消し・取り外しを反映する", async () => {
  const saved = { ...content, profile: { portrait: missing } };
  const server = edit(saved);
  const first = within(await screen.findByRole("group", { name: "行 1" }));
  const second = within(screen.getByRole("group", { name: "行 2" }));
  await first.findByText("非公開");
  await second.findByText("画像がありません");
  await save();
  await screen.findByText("ページモジュールを更新しました。");
  expect(server.pageModules()[0]?.content).toEqual(saved);
  await userEvent.keyboard("{Escape}");
  await pickRidge(button("差し替える（行 2 / 肖像）"), "キャンセル");
  expect(second.getByText("画像がありません")).toBeDefined();
  await pickRidge(button("差し替える（行 2 / 肖像）"), "選択を確定");
  const image = await second.findByRole("img", { name: /夕日の残る空/v });
  expect(image.getAttribute("src")).toContain("dusk-ridge");
  await userEvent.click(button("外す（行 1 / 肖像）"));
  expect(document.activeElement).toBe(
    button("画像一覧から選ぶ（行 1 / 肖像）"),
  );
  await save();
  await waitFor(() => {
    expect(server.pageModules()[0]?.content).toEqual({
      ...saved,
      rows: [{}, { portrait: imageId("夕暮れの稜線") }],
    });
  });
});

test("必須画像の誤りが出た後、任意の group を空に戻して保存できる", async () => {
  const server = edit();
  const note = await screen.findByRole("textbox", { name: "補足" });
  await save();
  await screen.findByText("入力してください。");
  await userEvent.clear(note);
  await save();
  await screen.findByText("ページモジュールを更新しました。");
  expect(server.pageModules()[0]?.content).toEqual({
    caption: content.caption,
    rows: content.rows,
  });
});

test("画像の初回取得と再取得の失敗を欄で再試行し、最新の公開状態と focus を引き継ぐ", async () => {
  const server = createImageRoutes([{ title: "海" }]);

  const failNext = () => {
    server.replyNext("admin/images/get", () => ({
      error: "INTERNAL_SERVER_ERROR",
      defined: false,
    }));
  };

  const app = createTestApp({ path: "/", routes: server.routes });
  app.queryClient.setDefaultOptions({ queries: { retry: false } });
  await app.router.load();
  const id = server.images()[0]?.id ?? "";

  const Fields = ({ labels }: Record<"labels", readonly string[]>) => {
    const form = useAppForm({});

    return <form.AppForm>{labels.map((label) => field(label))}</form.AppForm>;
  };

  const field = (label: string) => (
    <ContentImageField
      key={label}
      name={label}
      value={id}
      label={label}
      target={label}
      required={false}
      onChange={() => undefined}
    />
  );

  failNext();

  const { rerender } = render(<Fields labels={["表紙"]} />, {
    wrapper: withAppProviders(app),
  });

  const retry = await screen.findByRole("button", { name: "もう一度試す" });
  expect(screen.queryByText("画像がありません")).toBeNull();
  await userEvent.tab();
  expect(document.activeElement).toBe(retry);
  await userEvent.keyboard("{Enter}");
  await screen.findByText("海");
  expect(document.activeElement).toBe(button("差し替える（表紙）"));
  server.routes["admin/images/unpublish"]({ id });
  failNext();
  rerender(<Fields labels={["表紙", "挿絵"]} />);
  await waitFor(() => {
    expect(screen.getAllByText("画像を読み込めませんでした")).toHaveLength(2);
  });
  expect(screen.queryByText("海")).toBeNull();
  await userEvent.click(
    within(screen.getByRole("group", { name: "挿絵" })).getByRole("button", {
      name: "もう一度試す",
    }),
  );
  await waitFor(() => {
    expect(screen.getAllByText("非公開")).toHaveLength(2);
  });
  expect(document.activeElement).toBe(button("差し替える（挿絵）"));
});
