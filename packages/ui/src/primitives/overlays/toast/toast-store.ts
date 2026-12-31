import { UNSTABLE_ToastQueue as AriaToastQueue } from "react-aria-components";

import type {
  ToastController,
  ToastFilter,
  ToastMessage,
} from "@analemma/ui/primitives/overlays/toast/toast-context";

const DEFAULT_SUCCESS_DURATION = 5000;

type ScheduleUpdate = (apply: () => void) => void;

const runImmediately: ScheduleUpdate = (apply) => {
  apply();
};

let defaultSchedule: ScheduleUpdate = runImmediately;

const queues = new WeakMap<ToastStore, AriaToastQueue<ToastMessage>>();

const resolveTimeout = ({
  tone,
  duration,
}: Pick<ToastMessage, "tone" | "duration">): number | undefined => {
  const resolved =
    duration === undefined
      ? tone === "success"
        ? DEFAULT_SUCCESS_DURATION
        : null
      : duration;

  return resolved !== null && Number.isFinite(resolved) && resolved > 0
    ? resolved
    : undefined;
};

/** Toast の queue と controller を保持するストア。 */
export class ToastStore {
  /** 名目型として区別するための内部フィールド。 */
  readonly #brand = true;

  /** Toast を表示・クローズする controller。 */
  readonly controller: ToastController;

  private constructor(controller: ToastController) {
    this.controller = controller;
    void this.#brand;
  }

  /** 内部の queue と controller をまとめて生成する。 */
  static create(schedule?: ScheduleUpdate): ToastStore {
    const pendingUpdates: (() => void)[] = [];

    const queue = new AriaToastQueue<ToastMessage>({
      wrapUpdate: (update) => {
        pendingUpdates.push(update);

        if (pendingUpdates.length > 1) return;

        const run = schedule ?? defaultSchedule;

        run(() => {
          const updates = pendingUpdates.splice(0);

          for (const applyUpdate of updates) {
            applyUpdate();
          }
        });
      },
    });

    const keyed = new Map<string, string>();
    const active = new Map<string, ToastMessage["tone"]>();

    const close = (id: string): void => {
      const queueKey = keyed.get(id);

      if (queueKey === undefined) return;

      keyed.delete(id);
      active.delete(queueKey);
      queue.close(queueKey);
    };

    const closeAll = (filter?: ToastFilter): void => {
      const targetTone = filter?.tone;
      const toClose: string[] = [];

      for (const [queueKey, tone] of active) {
        if (targetTone === undefined || tone === targetTone) {
          toClose.push(queueKey);
        }
      }

      for (const queueKey of toClose) {
        active.delete(queueKey);
        queue.close(queueKey);
      }
    };

    const show = (message: ToastMessage) => {
      const { id } = message;

      if (id !== undefined) {
        const previous = keyed.get(id);

        if (previous !== undefined) {
          keyed.delete(id);
          active.delete(previous);
          queue.close(previous);
        }
      }

      const timeout = resolveTimeout(message);
      let queueKey = "";

      const forget = (): void => {
        active.delete(queueKey);

        if (id !== undefined && keyed.get(id) === queueKey) {
          keyed.delete(id);
        }
      };

      queueKey = queue.add(message, {
        ...(timeout === undefined ? {} : { timeout }),
        onClose: forget,
      });
      active.set(queueKey, message.tone);

      if (id !== undefined) {
        keyed.set(id, queueKey);
      }

      return () => {
        forget();
        queue.close(queueKey);
      };
    };

    const store = new ToastStore({ show, close, closeAll });

    queues.set(store, queue);

    return store;
  }
}

/** Provider の外からも Toast を操作できるストアを作る。 */
export const createToastStore = (schedule?: ScheduleUpdate): ToastStore =>
  ToastStore.create(schedule);

/** Toast の更新を反映する既定の関数を登録する。 */
export const registerToastScheduler = (schedule: ScheduleUpdate): void => {
  defaultSchedule = schedule;
};

/** `ToastStore` に結び付いた内部の queue を返す。 */
export const readToastQueue = (
  store: ToastStore,
): AriaToastQueue<ToastMessage> => {
  const queue = queues.get(store);

  if (queue === undefined) {
    throw new Error(
      "ToastProvider の store には createToastStore の返り値を渡してください。",
    );
  }

  return queue;
};
