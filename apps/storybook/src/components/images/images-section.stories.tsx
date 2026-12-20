import type { Meta, StoryObj } from "@storybook/react-vite";
import { QueryClientProvider } from "@tanstack/react-query";
import { RouterContextProvider, useRouterState } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";

import { Button } from "@analemma/ui/primitives/button";

import { ImagePicker } from "@/components/images/image-picker";
import { ImagesSection } from "@/components/images/images-section";
import { AppShell } from "@/components/shell/ui/app-shell";
import { useTranslate } from "@/i18n/use-translate";
import type { ImageSummary } from "@/queries/images-query";
import type { FakeReply } from "@/testing/create-fake-api";
import { createTestApp } from "@/testing/create-test-app";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { failedReply, pendingReply } from "@/testing/fake-routes/fake-replies";
import { paginatedImages, sampleImageLibrary } from "@/testing/sample-images";

const MANY = { ...sampleImageLibrary, images: paginatedImages(60) };

const INSERTABLE = { excludesUnpublished: true };

const LIBRARIES: Partial<
  Record<State, Parameters<typeof createImageRoutes>[0]>
> = {
  empty: [],
  insertable: sampleImageLibrary,
  noInsertable: [{ title: "港の灯り", published: false }],
};

type ListProps = {
  /** Story の状態。 */
  state: State;
  /** 選び直す画像。 */
  initial?: ImageSummary | undefined;
};

const List = ({ state, initial }: ListProps): ReactNode => {
  const t = useTranslate();
  const [open, setOpen] = useState(true);
  const [image, setImage] = useState(initial);
  const [count, setCount] = useState(initial === undefined ? 0 : 1);

  const ready = useRouterState({
    select: (router) => router.matches.length > 0,
  });

  const isInsertable = state === "insertable" || state === "noInsertable";

  const isSingle =
    state === "single" ||
    state === "singleLoading" ||
    state === "selected" ||
    isInsertable;

  const candidates = isInsertable
    ? {
        scope: INSERTABLE,
        emptyMessage: {
          title: t("articles.editor.image.emptyTitle"),
          description: t("articles.editor.image.emptyDescription"),
        },
      }
    : {};

  if (ready && (isSingle || state === "multiple" || state === "pending")) {
    const close = (): void => {
      setOpen(false);
    };

    return (
      <>
        <Button
          onPress={() => {
            setOpen(true);
          }}
        >
          {t("imagePicker.title")}
        </Button>
        <output>{t("imagePicker.selected", { count })}</output>
        {open &&
          (isSingle ? (
            <ImagePicker
              {...candidates}
              mode="single"
              initialImage={image}
              onClose={close}
              onConfirm={(chosen) => {
                setImage(chosen);
                setCount(1);
                close();
              }}
            />
          ) : (
            <ImagePicker
              mode="multiple"
              isPending={state === "pending" && count > 0}
              onClose={close}
              onConfirm={(images) => {
                setCount(images.length);

                if (state !== "pending") close();
              }}
            />
          ))}
      </>
    );
  }

  return ready ? <ImagesSection imageHref={() => "/"} /> : null;
};

type State =
  | "pending"
  | "selected"
  | "single"
  | "insertable"
  | "noInsertable"
  | "singleLoading"
  | "multiple"
  | "more"
  | "empty"
  | "loading"
  | "loadFailed"
  | "moreFailed";

const Example = ({ state }: Record<"state", State>): ReactNode => {
  const [app] = useState(() => {
    const { routes, images } = createImageRoutes(LIBRARIES[state] ?? MANY);

    const list = routes["admin/images/list"];

    const preview = createTestApp({
      path: "/",
      routes: {
        ...routes,
        "admin/images/list": (input) => {
          if (state === "loading" || state === "singleLoading") {
            return pendingReply<FakeReply<"admin/images/list">>();
          }

          if (
            state === "loadFailed" ||
            (state === "moreFailed" && input.cursor !== undefined)
          ) {
            return failedReply();
          }

          return list(input);
        },
      },
    });

    void preview.router.load();

    return {
      ...preview,
      initial: state === "selected" ? images()[0] : undefined,
    };
  });

  return (
    <AppShell>
      <QueryClientProvider client={app.queryClient}>
        <RouterContextProvider router={app.router}>
          <List state={state} initial={app.initial} />
        </RouterContextProvider>
      </QueryClientProvider>
    </AppShell>
  );
};

const meta = {
  title: "components/images/ImagesSection",
  component: Example,
  args: { state: "more" },
  argTypes: { state: { control: false } },
  parameters: { layout: "padded", contentLang: null, stage: null },
} satisfies Meta<typeof Example>;

export default meta;

type Story = StoryObj<typeof meta>;

export const More: Story = {};
export const MoreFailed: Story = { args: { state: "moreFailed" } };
export const Empty: Story = { args: { state: "empty" } };
export const Loading: Story = { args: { state: "loading" } };
export const LoadFailed: Story = { args: { state: "loadFailed" } };

export const Pending: Story = { args: { state: "pending" } };
export const Single: Story = { args: { state: "single" } };
export const SingleLoading: Story = { args: { state: "singleLoading" } };
export const Multiple: Story = { args: { state: "multiple" } };

/** 本文に差し込む画像を選ぶときの、非公開の画像を除いた候補。 */
export const SingleWithoutUnpublished: Story = {
  args: { state: "insertable" },
};

/** 非公開の画像しか無いときの、本文に差し込む画像の候補。 */
export const SingleWithoutUnpublishedEmpty: Story = {
  args: { state: "noInsertable" },
};

export const SingleSelected: Story = { args: { state: "selected" } };
