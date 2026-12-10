import { UNSTABLE_ToastQueue as AriaToastQueue } from "react-aria-components";

import type {
  ToastController,
  ToastFilter,
  ToastMessage,
} from "@analemma/ui/primitives/overlays/toast/toast-context";

const DEFAULT_SUCCESS_DURATION = 5000;

type ScheduleUpdate = (apply: () => void) => void;

type ToastStore = {
  /** React Aria の Toast queue。 */
  readonly queue: AriaToastQueue<ToastMessage>;
  /** 更新の反映方法を差し替える関数。 */
  readonly setSchedule: (next: ScheduleUpdate) => void;
};

const stores = new WeakMap<ToastController, ToastStore>();

const runImmediately: ScheduleUpdate = (apply) => {
  apply();
};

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

/** Provider の外からも Toast を操作できる窓口を作る。 */
export const createToastController = (): ToastController => {
  const pendingUpdates: (() => void)[] = [];
  let schedule: ScheduleUpdate = runImmediately;

  const queue = new AriaToastQueue<ToastMessage>({
    wrapUpdate: (update) => {
      pendingUpdates.push(update);

      if (pendingUpdates.length > 1) return;

      schedule(() => {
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

  const controller: ToastController = { show, close, closeAll };

  stores.set(controller, {
    queue,
    setSchedule: (next) => {
      schedule = next;
    },
  });

  return controller;
};

/** 窓口に結び付いた queue を返し、更新の反映方法を設定する。 */
export const attachToastQueue = (
  controller: ToastController,
  schedule: ScheduleUpdate,
): AriaToastQueue<ToastMessage> => {
  const store = stores.get(controller);

  if (store === undefined) {
    throw new Error(
      "ToastProvider の controller には createToastController の返り値を渡してください。",
    );
  }

  store.setSchedule(schedule);

  return store.queue;
};
