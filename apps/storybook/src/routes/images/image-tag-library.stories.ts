import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { toLocale } from "@/i18n/locales";
import { RESOURCES } from "@/i18n/resources";
import type { ImageListOptions } from "@/queries/images-query";
import { AppPreview } from "@/testing/app-preview";
import type { FakeReply, FakeRoutes } from "@/testing/create-fake-api";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { pendingReply } from "@/testing/fake-routes/fake-replies";
import { taggedLibrary } from "@/testing/fake-routes/samples/tagged-images";

const meta = {
  title: "screens/ImageTagLibrary",
  component: AppPreview,
  args: {
    path: "/images",
    createRoutes: (): FakeRoutes => createImageRoutes(taggedLibrary).routes,
  },
  argTypes: {
    path: { control: false },
    createRoutes: { control: false },
  },
  parameters: { layout: "fullscreen", contentLang: null, stage: null },
} satisfies Meta<typeof AppPreview>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Library: Story = {};
export const Management: Story = { args: { path: "/images/tags" } };

const pathWithTags = (...names: string[]) => {
  const ids = taggedLibrary.tags
    .filter((tag) => names.includes(tag.name))
    .map((tag) => tag.id);

  return (
    "/images?" + new URLSearchParams({ tags: JSON.stringify(ids) }).toString()
  );
};

const labels = (canvas: HTMLElement) =>
  RESOURCES[toLocale(canvas.ownerDocument.documentElement.lang)].translation;

const holdResponses =
  (pending: (input: ImageListOptions) => boolean) => (): FakeRoutes => {
    const { routes } = createImageRoutes(taggedLibrary);

    return {
      ...routes,
      "admin/images/list": (input) =>
        pending(input)
          ? pendingReply<FakeReply<"admin/images/list">>()
          : routes["admin/images/list"](input),
      "admin/images/counts": (input) =>
        pending(input)
          ? pendingReply<FakeReply<"admin/images/counts">>()
          : routes["admin/images/counts"](input),
    };
  };

export const LoadingWithMatchingPhotos: Story = {
  args: {
    path: pathWithTags("夕景"),
    createRoutes: holdResponses(
      ({ tags }) => Array.isArray(tags) && tags.length === 2,
    ),
  },
  /** 夕景に山を加え、読み込み済みの画像と未確定の枚数を表示する。 */
  play: async ({ canvas, canvasElement }) => {
    const text = labels(canvasElement);

    const list = await canvas.findByRole("list", {
      busy: false,
      name: text["images.title"],
    });

    const photos = within(list).getAllByRole("link");

    if (!canvas.queryByRole("button", { name: "山" })) {
      (
        await canvas.findByRole("button", { name: text["imageFilter.expand"] })
      ).click();
    }

    (await canvas.findByRole("button", { name: "山" })).click();

    const preview = await canvas.findByRole("list", {
      busy: true,
      name: text["images.title"],
    });

    await expect(within(preview).getAllByRole("link")).toHaveLength(
      photos.length,
    );
    await expect(photos.every((photo) => preview.contains(photo))).toBe(true);
    await expect(await canvas.findAllByText("–")).toHaveLength(2);
  },
};

export const LoadingWithoutMatchingPhotos: Story = {
  args: {
    path: pathWithTags("山"),
    createRoutes: holdResponses(({ tags }) => tags === "untagged"),
  },
  /** 山からタグ無しに切り替え、取得済みの画像では該当がない間の表示を開く。 */
  play: async ({ canvas, canvasElement }) => {
    const text = labels(canvasElement);
    await canvas.findByRole("list", {
      busy: false,
      name: text["images.title"],
    });

    (
      await canvas.findByRole("button", { name: text["imageFilter.untagged"] })
    ).click();
    await canvas.findByText(text["images.loading"]);
    await expect(
      await canvas.findByText(text["imageFilter.loadingStatus"]),
    ).toBeVisible();
    await expect(canvas.queryByRole("term")).toBeNull();
    await expect(
      canvas.queryByRole("list", { name: text["images.title"] }),
    ).toBeNull();
  },
};

export const LoadingMatchMode: Story = {
  args: {
    path: pathWithTags("山", "夕景"),
    createRoutes: holdResponses(({ match }) => match === "all"),
  },
  /** すべて含むに切り替え、画像の応答を待つ間も両方の枚数を表示する。 */
  play: async ({ canvas, canvasElement }) => {
    const text = labels(canvasElement);
    await canvas.findByRole("list", {
      busy: false,
      name: text["images.title"],
    });

    const all = await canvas.findByRole("radio", {
      name: text["imageFilter.matchAll"],
      description: /\d/v,
    });

    all.click();
    await canvas.findByRole("list", { busy: true, name: text["images.title"] });
    await expect(all).toBeChecked();
    await expect(all).toHaveAccessibleDescription(/\d/v);
    await expect(
      canvas.getByRole("radio", { name: text["imageFilter.matchAny"] }),
    ).toHaveAccessibleDescription(/\d/v);
  },
};
