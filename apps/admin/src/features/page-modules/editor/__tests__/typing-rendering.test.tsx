import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, spyOn, test } from "bun:test";
import { Profiler } from "react";

import { fieldDefinitions } from "@analemma/contract";
import * as inputs from "@analemma/ui/primitives/form-fields";

import * as groups from "../../ui/content-group";

import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";
import { kind, page } from "@/testing/page-module-samples";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const fields = fieldDefinitions.parse([
  { type: "text", key: "caption", label: "説明" },
  {
    type: "repeat",
    key: "rows",
    label: "行",
    fields: [{ type: "text", key: "body", label: "本文" }],
  },
]);

const UNRELATED = ["slug", "タイトル", "説明", "行 2"];

test("repeat の要素に文字を入力しても、ほかの入力欄とほかの要素を再レンダリングしない", async () => {
  const counts = new Map<string, number>();

  const count = (id: string) => {
    counts.set(id, (counts.get(id) ?? 0) + 1);
  };

  const { TextField } = inputs;
  using textFields = spyOn(inputs, "TextField").mockImplementation((props) => (
    <Profiler id={props.label} onRender={count}>
      {TextField(props)}
    </Profiler>
  ));
  const { ContentGroup } = groups;
  using rows = spyOn(groups, "ContentGroup").mockImplementation((props) => (
    <Profiler id={props.label} onRender={count}>
      {ContentGroup(props)}
    </Profiler>
  ));

  const server = createPageModuleRoutes({
    kinds: [{ name: kind.name, label: kind.label, fields }],
    pageModules: [
      {
        ...page,
        content: { caption: "画像", rows: [{ body: "1" }, { body: "2" }] },
      },
    ],
  });

  const [stored] = server.pageModules();

  if (stored === undefined) throw new Error("ページモジュールがありません");

  renderApp({ path: "/page-modules/" + stored.id, routes: server.routes });

  const first = within(await screen.findByRole("group", { name: "行 1" }));
  const body = first.getByRole("textbox", { name: "本文" });
  const unrelated = () => UNRELATED.map((label) => counts.get(label) ?? 0);
  const before = unrelated();
  const typed = counts.get("本文") ?? 0;

  expect(textFields).toHaveBeenCalled();
  expect(rows).toHaveBeenCalled();
  expect(before.every((commits) => commits > 0)).toBe(true);

  await userEvent.type(body, "山");
  expect(screen.getByDisplayValue("1山")).toBe(body);
  expect(counts.get("本文") ?? 0).toBeGreaterThan(typed);
  expect(unrelated()).toEqual(before);

  await userEvent.type(body, "川");
  expect(screen.getByDisplayValue("1山川")).toBe(body);
  expect(unrelated()).toEqual(before);
});

test("server の誤りが付いたときも編集して消したときも、無関係な入力欄と要素を再レンダリングしない", async () => {
  const counts = new Map<string, number>();

  const count = (id: string) => {
    counts.set(id, (counts.get(id) ?? 0) + 1);
  };

  const { TextField } = inputs;
  using textFields = spyOn(inputs, "TextField").mockImplementation((props) => (
    <Profiler id={props.label} onRender={count}>
      {TextField(props)}
    </Profiler>
  ));
  const { ContentGroup } = groups;
  using rows = spyOn(groups, "ContentGroup").mockImplementation((props) => (
    <Profiler id={props.label} onRender={count}>
      {ContentGroup(props)}
    </Profiler>
  ));

  const server = createPageModuleRoutes({
    kinds: [{ name: kind.name, label: kind.label, fields }],
    pageModules: [
      {
        ...page,
        content: { caption: "画像", rows: [{ body: "1" }, { body: "2" }] },
      },
    ],
  });

  const [stored] = server.pageModules();

  if (stored === undefined) throw new Error("ページモジュールがありません");

  server.replyNext("admin/pageModules/update", () => ({
    error: "INVALID_CONTENT",
    data: {
      issues: [
        { path: ["rows", 0, "body"], code: "too_big", message: "Too big" },
      ],
    },
  }));

  renderApp({ path: "/page-modules/" + stored.id, routes: server.routes });

  const first = within(await screen.findByRole("group", { name: "行 1" }));
  const body = first.getByRole("textbox", { name: "本文" });
  const unrelated = () => UNRELATED.map((label) => counts.get(label) ?? 0);

  expect(textFields).toHaveBeenCalled();
  expect(rows).toHaveBeenCalled();

  const [save] = screen.getAllByRole("button", { name: "保存" });

  if (save === undefined) throw new Error("保存のボタンがありません");

  await userEvent.click(save);
  await first.findByText("長すぎます。");

  const afterError = unrelated();
  const bodyBeforeClear = counts.get("本文") ?? 0;

  await userEvent.type(body, "A");
  expect(first.queryByText("長すぎます。")).toBeNull();
  expect(counts.get("本文") ?? 0).toBeGreaterThan(bodyBeforeClear);
  expect(unrelated()).toEqual(afterError);
});
