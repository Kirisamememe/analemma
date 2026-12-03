import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";

import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

test("別のタブでタイトルとタグが変わり、後のページにも重複して返った画像を、後のページの位置とタグで表示する", async () => {
  const tag = { name: "山", id: "019b0000-0000-7000-8000-00000000000a" };

  const server = createImageRoutes({
    tags: [tag],
    images: Array.from({ length: 52 }, (_, i) => ({
      title: `A${String(i).padStart(2, "0")}`,
      tags: i === 0 || i === 7 ? [tag] : [],
    })),
  });

  const gate = Promise.withResolvers<undefined>();
  renderApp({
    path: "/images?order=taken",
    routes: {
      ...server.routes,
      "admin/images/list": async (input) => {
        if (input.tags !== undefined) await gate.promise;

        const reply = server.routes["admin/images/list"](input);

        if (input.cursor !== undefined && "output" in reply) {
          const moved = server.images()[0];

          return moved === undefined
            ? reply
            : {
                output: {
                  ...reply.output,
                  images: [...reply.output.images, moved],
                },
              };
        }

        return reply;
      },
    },
  });
  const image = await screen.findByRole("link", { name: /A00$/v });
  const [changed] = server.images();

  if (changed === undefined) throw new Error("タイトルを変える画像が必要です");

  server.routes["admin/images/update"]({
    id: changed.id,
    title: "Z99",
    description: null,
    alt: null,
  });
  server.routes["admin/images/removeTag"]({ id: changed.id, tagId: tag.id });

  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "さらに読み込む" }));
  const renamed = await screen.findByRole("link", { name: /Z99$/v });
  const list = screen.getByRole("list", { name: "画像" });
  const links = within(list).getAllByRole("link");
  expect(links).toHaveLength(52);
  expect(links.at(-1)).toBe(renamed);
  expect(renamed).toBe(image);
  expect(document.activeElement).toBe(
    within(list).getByRole("link", { name: /A50$/v }),
  );
  expect(screen.queryByRole("button", { name: "さらに読み込む" })).toBeNull();
  const mountain = within(list).getByRole("link", { name: /A07$/v });
  await user.click(screen.getByRole("button", { name: tag.name }));
  await screen.findByRole("list", { name: "画像", busy: true });
  expect(within(list).getAllByRole("link")).toEqual([mountain]);
  gate.resolve(undefined);
  await screen.findByRole("list", { name: "画像", busy: false });
  expect(within(list).getAllByRole("link")).toEqual([mountain]);
});
