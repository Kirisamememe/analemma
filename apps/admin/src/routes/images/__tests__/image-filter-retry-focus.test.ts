import { act, cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";

import { IMAGES_QUERY_KEY } from "@/queries/images-query";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { failedReply } from "@/testing/fake-routes/fake-replies";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const mountain = { name: "山", id: "019b0000-0000-7000-8000-00000000000a" };
const sea = { name: "海", id: "019b0000-0000-7000-8000-00000000000b" };

test.each([
  { moved: false, expected: "確定した先頭の画像に focus を移す" },
  { moved: true, expected: "管理者が移ったボタンに focus を残す" },
])("絞り込みを再試行したとき、$expected", async ({ moved }) => {
  const { routes } = createImageRoutes({
    tags: [mountain, sea],
    images: [
      ...Array.from({ length: 52 }, (_, i) => ({
        title: `海辺 ${i}`,
        tags: [sea],
      })),
      { title: "尾根", tags: [mountain] },
    ],
  });

  let offline = true;
  const gate = Promise.withResolvers<undefined>();

  const { queryClient } = renderApp({
    path: `/images?tags=${mountain.id}`,
    routes: {
      ...routes,
      "admin/images/list": async (input) => {
        if (Array.isArray(input.tags) && input.tags.length === 2) {
          if (offline) return failedReply();

          await gate.promise;
        }

        return routes["admin/images/list"](input);
      },
    },
  });

  queryClient.setQueryDefaults(IMAGES_QUERY_KEY, { retry: false });
  const user = userEvent.setup();
  await screen.findByRole("link", { name: /尾根$/v });
  const chip = screen.getByRole("button", { name: sea.name });
  await user.click(chip);

  const retry = await screen.findByRole("button", { name: "もう一度試す" });

  offline = false;
  await user.click(retry);
  const temporary = await screen.findByRole("link", { name: /尾根$/v });

  expect(document.activeElement === temporary).toBe(false);

  if (moved) {
    act(() => {
      chip.focus();
    });
  }

  gate.resolve(undefined);
  const first = await screen.findByRole("link", { name: /海辺 0$/v });
  expect(temporary.isConnected).toBe(false);
  await waitFor(() => {
    expect(document.activeElement === (moved ? chip : first)).toBe(true);
  });
});
