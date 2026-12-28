import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, mock, spyOn, test } from "bun:test";
import { Profiler } from "react";

import { fieldDefinitions } from "@analemma/contract";
import * as inputs from "@analemma/ui/primitives/form-fields";

import * as groups from "../../ui/content-group";
import * as changedFields from "../../ui/editor/panel/changed-fields";
import * as codeBoxes from "../../ui/editor/panel/code-box";
import * as repeatItemCards from "../../ui/repeat/repeat-item-card";

import * as displays from "@/components/shell/ui/hooks/use-is-displayed";
import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";
import { confirmSave } from "@/testing/forms/confirm-save";
import { WIDE_LAYOUT } from "@/testing/forms/wide-layout";
import { kind, page } from "@/testing/page-module-samples";
import { renderApp } from "@/testing/render-app";

beforeEach(() => {
  spyOn(displays, "useIsDisplayed").mockReturnValue(WIDE_LAYOUT);
});

afterEach(() => {
  cleanup();
  mock.restore();
});

const fields = fieldDefinitions.parse([
  { type: "text", key: "caption", label: "説明" },
  {
    type: "repeat",
    key: "rows",
    label: "行",
    fields: [{ type: "text", key: "body", label: "本文" }],
  },
]);

const once = (commits: readonly number[]) => commits.map((n) => n + 1);

const UNRELATED = ["slug", "タイトル", "説明", "行 2"];

test("repeat の要素に文字を入力しても、ほかの入力欄とほかの要素を再レンダリングせず、続けて入力しても、変えたフィールドの一覧を再レンダリングしない", async () => {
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
  const { RepeatItemCard } = repeatItemCards;
  using itemCards = spyOn(repeatItemCards, "RepeatItemCard").mockImplementation(
    (props) => (
      <Profiler id={props.label} onRender={count}>
        {RepeatItemCard(props)}
      </Profiler>
    ),
  );

  const { ChangedFields } = changedFields;
  using lists = spyOn(changedFields, "ChangedFields").mockImplementation(
    (props) => (
      <Profiler id="一覧" onRender={count}>
        {ChangedFields(props)}
      </Profiler>
    ),
  );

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
  expect(itemCards).toHaveBeenCalled();
  expect(before.every((commits) => commits > 0)).toBe(true);

  await userEvent.type(body, "山");
  expect(screen.getByDisplayValue("1山")).toBe(body);
  expect(counts.get("本文") ?? 0).toBeGreaterThan(typed);
  expect(unrelated()).toEqual(before);
  expect(lists).toHaveBeenCalled();

  const listed = counts.get("一覧") ?? 0;

  expect(listed).toBeGreaterThan(0);

  await userEvent.type(body, "川");
  expect(screen.getByDisplayValue("1山川")).toBe(body);
  expect(unrelated()).toEqual(before);
  expect(counts.get("一覧")).toBe(listed);
});

test("保存の始めと終わりには入力欄だけを1回ずつ、server の誤りが付いて消えるときはその場所だけを再レンダリングする", async () => {
  const counts = new Map<string, number>();
  const groupCounts = new Map<string, number>();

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
  using rows = spyOn(groups, "ContentGroup").mockImplementation((props) => {
    groupCounts.set(props.label, (groupCounts.get(props.label) ?? 0) + 1);

    return (
      <Profiler id={props.label} onRender={count}>
        {ContentGroup(props)}
      </Profiler>
    );
  });
  const { RepeatItemCard } = repeatItemCards;
  using itemCards = spyOn(repeatItemCards, "RepeatItemCard").mockImplementation(
    (props) => {
      groupCounts.set(props.label, (groupCounts.get(props.label) ?? 0) + 1);

      return (
        <Profiler id={props.label} onRender={count}>
          {RepeatItemCard(props)}
        </Profiler>
      );
    },
  );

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

  const requested = Promise.withResolvers<undefined>();
  const reply = Promise.withResolvers<undefined>();

  server.replyNext("admin/pageModules/update", async () => {
    requested.resolve(undefined);
    await reply.promise;

    return {
      error: "INVALID_CONTENT",
      data: {
        issues: [
          { path: ["rows", 0], code: "too_small", message: "Too small" },
          { path: ["rows", 0, "body"], code: "too_big", message: "Too big" },
        ],
      },
    };
  });

  renderApp({ path: "/page-modules/" + stored.id, routes: server.routes });

  const first = within(await screen.findByRole("group", { name: "行 1" }));
  const body = first.getByRole("textbox", { name: "本文" });
  const unrelated = () => UNRELATED.map((label) => counts.get(label) ?? 0);

  expect(textFields).toHaveBeenCalled();
  expect(rows).toHaveBeenCalled();
  expect(itemCards).toHaveBeenCalled();

  const save = screen.getByRole("button", { name: "保存" });

  await userEvent.type(body, "X");

  const beforeSave = unrelated();
  const groupsBeforeSave = new Map(groupCounts);

  await userEvent.click(save);
  await confirmSave();
  await requested.promise;
  await waitFor(() => {
    expect(save.getAttribute("aria-disabled")).toBe("true");
    expect(body.hasAttribute("readonly")).toBe(true);
  });

  const beforeError = unrelated();

  expect(beforeError).toEqual(once(beforeSave));
  expect(groupCounts).toEqual(groupsBeforeSave);

  const row1BeforeError = groupCounts.get("行 1") ?? 0;
  const bodyBeforeError = counts.get("本文") ?? 0;

  reply.resolve(undefined);
  await first.findByText("長すぎます。");
  await first.findByText("短すぎます。");

  expect(counts.get("本文") ?? 0).toBeGreaterThan(bodyBeforeError);
  expect(groupCounts.get("行 1") ?? 0).toBeGreaterThan(row1BeforeError);
  await waitFor(() => {
    expect(body.hasAttribute("readonly")).toBe(false);
  });
  expect(unrelated()).toEqual(once(beforeError));
  expect(groupCounts.get("行")).toBe(groupsBeforeSave.get("行"));
  expect(groupCounts.get("行 2")).toBe(groupsBeforeSave.get("行 2"));

  const afterError = unrelated();
  const rowsAfterError = groupCounts.get("行") ?? 0;
  const row1BeforeClear = groupCounts.get("行 1") ?? 0;
  const bodyBeforeClear = counts.get("本文") ?? 0;

  await userEvent.type(body, "A");
  expect(first.queryByText("長すぎます。")).toBeNull();
  expect(first.queryByText("短すぎます。")).toBeNull();
  expect(counts.get("本文") ?? 0).toBeGreaterThan(bodyBeforeClear);
  expect(groupCounts.get("行 1") ?? 0).toBeGreaterThan(row1BeforeClear);
  expect(unrelated()).toEqual(afterError);
  expect(groupCounts.get("行") ?? 0).toBe(rowsAfterError);
});

test("slug のほかを入力しても、取得のコードの箱を再レンダリングせず、レスポンスの JSON だけを替える", async () => {
  let commits = 0;

  const { CodeBox } = codeBoxes;
  using boxes = spyOn(codeBoxes, "CodeBox").mockImplementation((props) => {
    commits += 1;

    return CodeBox(props);
  });

  const server = createPageModuleRoutes({ kinds: [kind], pageModules: [page] });

  renderApp({
    path: "/page-modules/" + String(server.pageModules()[0]?.id),
    routes: server.routes,
  });

  const title = await screen.findByRole("textbox", { name: "タイトル" });
  const before = commits;

  expect(boxes).toHaveBeenCalled();

  await userEvent.type(title, "!");
  expect(screen.getByText(`"${page.title}!"`)).toBeDefined();
  expect(commits).toBe(before);

  await userEvent.type(screen.getByRole("textbox", { name: "slug" }), "-2");
  expect(commits).toBeGreaterThan(before);
});
