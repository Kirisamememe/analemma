import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import { usePinnedTagIds } from "../use-pinned-tag-ids";

import { tagsKey } from "@/queries/tags-query";
import { createTestApp } from "@/testing/create-test-app";
import { createTagRoutes } from "@/testing/fake-routes/create-tag-routes";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

const diary = { id: "019b0000-0000-7000-8000-000000000001", name: "手記" };
const sea = { id: "019b0000-0000-7000-8000-000000000002", name: "海" };
const sky = { id: "019b0000-0000-7000-8000-000000000003", name: "空" };

test("固定タグの ID だけを返し、普通のタグの並びが変わっても同じ集合を、固定タグが変わったら新しい集合を返す", async () => {
  let used = sea.id;

  const { routes } = createTagRoutes({
    tags: [diary, sea, sky],
    pinned: [diary.id],
    uses: { articles: () => [[used]] },
  });

  const app = createTestApp({ path: "/", routes });
  await app.router.load();

  const { result } = renderHook(() => usePinnedTagIds(), {
    wrapper: withAppProviders(app),
  });

  await waitFor(() => {
    expect([...result.current]).toEqual([diary.id]);
  });

  const reload = () =>
    act(async () => {
      await app.queryClient.refetchQueries({ queryKey: tagsKey("articles") });
    });

  const listed = () => app.queryClient.getQueryData(tagsKey("articles"));
  const before = { ids: result.current, list: listed() };

  used = sky.id;
  await reload();
  expect(listed()).not.toEqual(before.list);
  expect(result.current).toBe(before.ids);

  routes["admin/tags/pin"]({ id: sky.id });
  await reload();
  expect([...result.current]).toEqual([diary.id, sky.id]);
});
