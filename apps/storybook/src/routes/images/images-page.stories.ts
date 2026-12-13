import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor, within } from "storybook/test";

import { toLocale } from "@/i18n/locales";
import { RESOURCES } from "@/i18n/resources";
import type { ImageListOptions } from "@/queries/images-query";
import { AppPreview } from "@/testing/app-preview";
import type { FakeReply, FakeRoutes } from "@/testing/create-fake-api";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { failedReply, pendingReply } from "@/testing/fake-routes/fake-replies";
import { taggedLibrary } from "@/testing/fake-routes/images/tagged-images";
import {
  sampleImageLibrary,
  paginatedImages,
  type SampleImageName,
  sampleImage,
} from "@/testing/sample-images";

const IMAGES = sampleImageLibrary.images;
const MANY = { ...sampleImageLibrary, images: paginatedImages(96) };

const meta = {
  title: "screens/Images",
  component: AppPreview,
  args: {
    path: "/images",
    /** 画像が12枚ある server。 */
    createRoutes: (): FakeRoutes =>
      createImageRoutes(sampleImageLibrary).routes,
  },
  argTypes: {
    path: { control: false },
    createRoutes: { control: false },
  },
  parameters: { layout: "fullscreen", contentLang: null, stage: null },
} satisfies Meta<typeof AppPreview>;

export default meta;

type Story = StoryObj<typeof meta>;

const withServer = (createRoutes: () => FakeRoutes): Story => ({
  args: { createRoutes },
});

export const SeveralImages: Story = {};

const { tags, images } = taggedLibrary;

/** タグを付けた12枚の画像を返す。 */
const tagged = () =>
  createImageRoutes({ tags, images: images.slice(0, 12) }).routes;

export const TagFilters = withServer(tagged);

export const FilteredByStatus: Story = {
  args: {
    path: "/images?statuses=failed",
    /** 変換に失敗した理由が異なる画像を含む一覧。 */
    createRoutes: () => createImageRoutes(taggedLibrary).routes,
  },
};

export const MatchingAllTags: Story = {
  args: {
    path:
      "/images?" +
      new URLSearchParams({
        tags: JSON.stringify(tags.slice(0, 2).map(({ id }) => id)),
        match: "all",
        order: "taken",
      }).toString(),
    createRoutes: tagged,
  },
};

/** 変換中の画像と、変換できなかった画像が並ぶ一覧。 */
export const ConvertingImages = withServer(() => {
  const [first, second, third, ...rest] = IMAGES;

  return createImageRoutes({
    ...sampleImageLibrary,
    images: [
      { ...first, status: "processing", deliveryImages: [] },
      { ...second, status: "unreadable", deliveryImages: [] },
      { ...third, status: "interrupted", deliveryImages: [] },
      ...rest,
    ],
  }).routes;
});

export const ManyImages = withServer(() => createImageRoutes(MANY).routes);
export const Empty = withServer(() => createImageRoutes([]).routes);

export const Loading = withServer(() => ({
  ...createImageRoutes(sampleImageLibrary).routes,
  "admin/images/list": async () =>
    pendingReply<FakeReply<"admin/images/list">>(),
}));

export const LoadFailed = withServer(() => ({
  ...createImageRoutes(sampleImageLibrary).routes,
  "admin/images/list": failedReply,
}));

/** タグだけを読み込めず、画像は並ぶ一覧。 */
export const TagsFailed = withServer(() => ({
  ...tagged(),
  "admin/tags/list": failedReply,
}));

/** タグ・枚数・画像のすべてを読み込めない一覧。 */
export const EverythingFailed = withServer(() => ({
  ...tagged(),
  "admin/images/list": failedReply,
  "admin/images/counts": failedReply,
  "admin/tags/list": failedReply,
}));

export const MoreFailed = withServer(() => {
  const { routes } = createImageRoutes(MANY);

  return {
    ...routes,
    "admin/images/list": (input) =>
      input.cursor === undefined
        ? routes["admin/images/list"](input)
        : failedReply(),
  };
});

export const Uploading = withServer(() => {
  const { routes } = createImageRoutes(sampleImageLibrary, {
    deliveryImages: sampleImage("blossom"),
  });

  return {
    ...routes,
    "admin/images/upload": async (input) => {
      await new Promise((resolve) => {
        setTimeout(resolve, 1500);
      });

      return input.photo.name.includes("fail")
        ? failedReply()
        : routes["admin/images/upload"](input);
    },
  };
});

const UPLOAD_SAMPLES: readonly SampleImageName[] = [
  "dusk-ridge",
  "morning-lake",
  "sea-mist",
  "dunes",
  "night-harbor",
];

const sampleFile = async (name: SampleImageName): Promise<File> => {
  const response = await fetch(sampleImage(name)[0].url);

  if (!response.ok) {
    throw new Error(`見本の画像を読み込めませんでした: ${name}`);
  }

  const blob = await response.blob();

  return new File([blob], `${name}.webp`, { type: blob.type });
};

type UploadExample = {
  /** 転送中にしておく画像。 */
  pending?: readonly SampleImageName[];
  /** 初回の送信が失敗する画像。 */
  failures?: readonly SampleImageName[];
  /** 受け取った後、変換を終えない画像。 */
  converting?: readonly SampleImageName[];
  /** 変換できなかった画像と、その状態。 */
  unconverted?: Partial<Record<SampleImageName, "unreadable" | "interrupted">>;
};

const uploadStory = ({
  pending = [],
  failures = [],
  converting = [],
  unconverted = {},
}: UploadExample = {}): Story => ({
  args: {
    ...(pending.length > 0 && {
      uploadProgress: (report) => {
        report(0.64);
      },
    }),
    /** ファイルを変換中の画像として受け取り、変換の結果を一覧と詳細に返す server。 */
    createRoutes: () => {
      const failOnce = new Set(failures);

      const { routes, convert } = createImageRoutes(sampleImageLibrary, {
        status: "processing",
      });

      return {
        ...routes,
        "admin/images/upload": (input) => {
          const name = UPLOAD_SAMPLES.find(
            (sample) => input.photo.name === `${sample}.webp`,
          );

          if (name !== undefined && failOnce.delete(name)) return failedReply();

          if (name !== undefined && pending.includes(name)) {
            return pendingReply<FakeReply<"admin/images/upload">>();
          }

          const reply = routes["admin/images/upload"](input);

          if (name === undefined || !("output" in reply)) return reply;

          if (!converting.includes(name)) {
            const failure = unconverted[name];

            convert(
              reply.output.id,
              failure === undefined
                ? { status: "published", deliveryImages: sampleImage(name) }
                : { status: failure },
            );
          }

          return reply;
        },
      };
    },
  },
  /** 画像一覧に見本の画像をまとめて落とし、指定した枚数がアップロードされるまで待つ。 */
  play: async ({ canvas }) => {
    const main = await canvas.findByRole("main");
    const list = await within(main).findByRole("list", { name: /.+/v });

    const files = await Promise.all(
      UPLOAD_SAMPLES.map((name) => sampleFile(name)),
    );

    const dataTransfer = new DataTransfer();

    for (const file of files) dataTransfer.items.add(file);

    list.dispatchEvent(
      new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer }),
    );

    const completed = pending.length > 0 ? 1 : files.length - failures.length;

    await waitFor(() =>
      expect(list.children).toHaveLength(IMAGES.length + completed),
    );

    const dialog = within(
      await within(list.ownerDocument.body).findByRole("dialog"),
    );

    const unconvertedName = UPLOAD_SAMPLES.find((name) => name in unconverted);

    const selected =
      pending[0] ?? failures[0] ?? unconvertedName ?? converting[0];

    if (selected) {
      dialog.getByRole("button", { name: `${selected}.webp` }).click();
    }

    if (pending.length > 0) {
      await waitFor(() =>
        expect(dialog.getAllByRole("progressbar")).toHaveLength(pending.length),
      );
    } else {
      await waitFor(() =>
        expect(dialog.queryAllByRole("progressbar")).toHaveLength(0),
      );
    }
  },
});

export const DraggingImages: Story = {
  /** 画像一覧に画像を重ね、落とす前の案内を表示する。 */
  play: async ({ canvas }) => {
    const main = await canvas.findByRole("main");
    const list = await within(main).findByRole("list", { name: /.+/v });
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(await sampleFile("morning-lake"));
    list.dispatchEvent(
      new DragEvent("dragenter", { bubbles: true, dataTransfer }),
    );
  },
};

export const UploadCarousel = uploadStory();

export const UploadInProgress = uploadStory({
  pending: ["morning-lake", "sea-mist"],
});

export const UploadPartiallyFailed = uploadStory({
  failures: ["morning-lake", "dunes"],
});

export const UploadAllFailed = uploadStory({ failures: UPLOAD_SAMPLES });

export const UploadConverting = uploadStory({
  converting: ["dunes", "night-harbor"],
});

export const UploadUnreadable = uploadStory({
  unconverted: { "morning-lake": "unreadable" },
});

export const UploadInterrupted = uploadStory({
  unconverted: { "sea-mist": "interrupted" },
});

// ---------------------------------------------
// タグの絞り込みの読み込み中
// ---------------------------------------------

const pathWithTags = (...names: string[]) => {
  const ids = taggedLibrary.tags
    .filter((tag) => names.includes(tag.name))
    .map((tag) => tag.id);

  return (
    "/images?" + new URLSearchParams({ tags: JSON.stringify(ids) }).toString()
  );
};

export const UpdatingCounts: Story = {
  args: {
    path: pathWithTags("山", "夕景"),
    /** 「旅」で変換中と変換失敗の画像も一覧に加わる server。 */
    createRoutes: () => createImageRoutes(taggedLibrary).routes,
  },
};

const labels = (canvas: HTMLElement) =>
  RESOURCES[toLocale(canvas.ownerDocument.documentElement.lang)].translation;

/** 名前がその文言で始まるか。 */
const startsWith =
  (label: string) =>
  (name: string): boolean =>
    name.startsWith(label);

/** 絞り込みの条件の Popover を開き、その中を返す。 */
const openConditions = async (canvasElement: HTMLElement) => {
  const label = labels(canvasElement)["listFilter.conditions"];

  (
    await within(canvasElement).findByRole("button", {
      name: startsWith(label),
    })
  ).click();

  return within(
    await within(canvasElement.ownerDocument.body).findByRole("dialog", {
      name: label,
    }),
  );
};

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

export const LoadingWithMatchingImages: Story = {
  args: {
    path: pathWithTags("夕景"),
    createRoutes: holdResponses(
      ({ tags: selected }) => Array.isArray(selected) && selected.length === 2,
    ),
  },
  /** 夕景に山を加え、読み込み済みの画像を表示し、一致条件には枚数を添えない。 */
  play: async ({ canvas, canvasElement }) => {
    const text = labels(canvasElement);

    const list = await canvas.findByRole("list", {
      busy: false,
      name: text["images.title"],
    });

    const items = within(list).getAllByRole("link");

    if (!canvas.queryByRole("button", { name: "山" })) {
      (
        await canvas.findByRole("button", {
          name: text["listFilter.expandTags"],
        })
      ).click();
    }

    (await canvas.findByRole("button", { name: "山" })).click();

    const preview = await canvas.findByRole("list", {
      busy: true,
      name: text["images.title"],
    });

    await expect(within(preview).getAllByRole("link")).toHaveLength(
      items.length,
    );
    await expect(items.every((image) => preview.contains(image))).toBe(true);

    const conditions = await openConditions(canvasElement);

    await expect(
      conditions.getByRole("radio", { name: text["listFilter.matchAny"] }),
    ).toBeVisible();
    await expect(
      conditions.getByRole("radio", { name: text["listFilter.matchAll"] }),
    ).toBeVisible();
  },
};

export const LoadingWithoutMatchingImages: Story = {
  args: {
    path: pathWithTags("山"),
    createRoutes: holdResponses(
      ({ tags: selected }) => selected === "untagged",
    ),
  },
  /** 山からタグ無しに切り替え、取得済みの画像では該当がない間の表示を開く。 */
  play: async ({ canvas, canvasElement }) => {
    const text = labels(canvasElement);
    await canvas.findByRole("list", {
      busy: false,
      name: text["images.title"],
    });

    const button = await canvas.findByRole("button", {
      name: startsWith(text["listFilter.conditions"]),
    });

    const summary = button.textContent;
    (
      await canvas.findByRole("button", { name: text["listFilter.untagged"] })
    ).click();
    await canvas.findByText(text["images.loading"]);
    await expect(
      canvas.queryByText(text["imageFilter.loadingStatus"]),
    ).toBeNull();
    await expect(button.textContent).toBe(summary);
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
  /** 絞り込みの条件ですべて含むに切り替え、画像の応答を待つ間も両方の枚数を表示する。 */
  play: async ({ canvas, canvasElement }) => {
    const text = labels(canvasElement);
    await canvas.findByRole("list", {
      busy: false,
      name: text["images.title"],
    });

    const conditions = await openConditions(canvasElement);

    const all = await conditions.findByRole("radio", {
      name: startsWith(text["listFilter.matchAll"]),
    });

    await expect(all).toHaveAccessibleName(/\d/v);
    all.click();
    await canvas.findByRole("list", { busy: true, name: text["images.title"] });
    await expect(all).toBeChecked();
    await expect(all).toHaveAccessibleName(/\d/v);
    await expect(
      conditions.getByRole("radio", {
        name: startsWith(text["listFilter.matchAny"]),
      }),
    ).toHaveAccessibleName(/\d/v);
  },
};
