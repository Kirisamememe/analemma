import { act, cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, mock, test } from "bun:test";
import { Profiler, type ReactNode } from "react";

import { BlockingStatusProvider } from "../blocking-status-provider";
import type { BlockingStatusController } from "../hooks/blocking-status-context";
import { useBlockingStatus } from "../hooks/use-blocking-status";

import { renderWithI18n } from "@/testing/render-with-i18n";

afterEach(cleanup);

type ProbeProps = {
  /** 取得した窓口を外へ渡す関数。 */
  readonly onReady: (controller: BlockingStatusController) => void;
};

const Probe = ({ onReady }: ProbeProps): ReactNode => {
  const controller = useBlockingStatus();

  onReady(controller);

  return <button type="button">操作</button>;
};

test("進行中は inert で背景を止めて閉じさせず、完了に切り替えた後に閉じると onClose を呼ぶ", async () => {
  let controller: BlockingStatusController | undefined;

  renderWithI18n(
    <BlockingStatusProvider locationKey="/items/1">
      <Probe
        onReady={(next) => {
          controller = next;
        }}
      />
    </BlockingStatusProvider>,
  );

  const action = screen.getByRole("button", { name: "操作" });
  const container = action.parentElement;

  expect(container?.hasAttribute("inert")).toBe(false);

  act(() => {
    controller?.show({ status: "pending", title: "保存しています" });
  });

  const pending = await screen.findByRole("dialog", { name: "保存しています" });

  expect(container?.hasAttribute("inert")).toBe(true);
  await userEvent.keyboard("{Escape}");
  expect(screen.getByRole("dialog", { name: "保存しています" })).toBe(pending);

  const onClose = mock(() => undefined);

  act(() => {
    controller?.show({
      status: "success",
      title: "保存しました。",
      onClose,
    });
  });

  const saved = await screen.findByRole("dialog", { name: "保存しました。" });

  expect(saved).toBe(pending);
  await userEvent.click(within(saved).getByRole("button", { name: "Close" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(container?.hasAttribute("inert")).toBe(false);
  expect(onClose).toHaveBeenCalledTimes(1);
});

test("keepAcrossNextNavigation は1回目の遷移だけまたぎ、進行中と通常の完了は遷移で閉じる", async () => {
  let controller: BlockingStatusController | undefined;
  const onClose = mock(() => undefined);

  const { rerender } = renderWithI18n(
    <BlockingStatusProvider locationKey="/new">
      <Probe
        onReady={(next) => {
          controller = next;
        }}
      />
    </BlockingStatusProvider>,
  );

  act(() => {
    controller?.show({
      status: "success",
      title: "作成しました。",
      keepAcrossNextNavigation: true,
      onClose,
    });
  });

  expect(
    await screen.findByRole("dialog", { name: "作成しました。" }),
  ).toBeDefined();

  rerender(
    <BlockingStatusProvider locationKey="/items/1">
      <Probe
        onReady={(next) => {
          controller = next;
        }}
      />
    </BlockingStatusProvider>,
  );

  expect(screen.getByRole("dialog", { name: "作成しました。" })).toBeDefined();

  rerender(
    <BlockingStatusProvider locationKey="/items">
      <Probe
        onReady={(next) => {
          controller = next;
        }}
      />
    </BlockingStatusProvider>,
  );

  expect(screen.queryByRole("dialog")).toBeNull();
  expect(onClose).not.toHaveBeenCalled();

  act(() => {
    controller?.show({ status: "pending", title: "保存しています" });
  });
  expect(
    await screen.findByRole("dialog", { name: "保存しています" }),
  ).toBeDefined();

  rerender(
    <BlockingStatusProvider locationKey="/other">
      <Probe
        onReady={(next) => {
          controller = next;
        }}
      />
    </BlockingStatusProvider>,
  );

  expect(screen.queryByRole("dialog")).toBeNull();
});

test("show と clear で状態 Dialog を開閉・切替しても、背景の children を再レンダリングしない", () => {
  let controller: BlockingStatusController | undefined;
  let renders = 0;

  const content = (
    <Profiler
      id="content"
      onRender={() => {
        renders += 1;
      }}
    >
      <Probe
        onReady={(next) => {
          controller = next;
        }}
      />
    </Profiler>
  );

  renderWithI18n(
    <BlockingStatusProvider locationKey="/items/1">
      {content}
    </BlockingStatusProvider>,
  );

  const initialRenders = renders;

  expect(initialRenders).toBeGreaterThan(0);

  act(() => {
    controller?.show({ status: "pending", title: "保存しています" });
  });
  expect(renders).toBe(initialRenders);

  act(() => {
    controller?.show({ status: "success", title: "保存しました。" });
  });
  expect(renders).toBe(initialRenders);

  act(() => {
    controller?.clear();
  });
  expect(renders).toBe(initialRenders);
});
