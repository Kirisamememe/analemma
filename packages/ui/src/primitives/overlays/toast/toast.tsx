import { type ReactNode, useCallback, useMemo, useRef, useState } from "react";
import {
  Button as AriaButton,
  Text as AriaText,
  UNSTABLE_Toast as AriaToast,
  UNSTABLE_ToastContent as AriaToastContent,
  UNSTABLE_ToastQueue as AriaToastQueue,
  UNSTABLE_ToastRegion as AriaToastRegion,
} from "react-aria-components";
import { flushSync } from "react-dom";

import { Icon } from "@analemma/ui/primitives/graphics";
import {
  ToastContext,
  type ToastController,
  type ToastMessage,
} from "@analemma/ui/primitives/overlays/toast/toast-context";
import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

const DEFAULT_SUCCESS_DURATION = 5000;
const TONE_ICONS = { success: "circle-check", danger: "circle-alert" } as const;

const toastStyle = tv({
  slots: {
    region: [
      "fixed inset-x-4 top-toast z-toast mx-auto max-w-sm",
      "flex flex-col gap-2",
      "rounded-surface outline-hidden is-focus-shown:focus-ring",
    ],
    toast:
      "rounded-surface shadow-overlay toast-animation is-focus-shown:focus-ring",
    panel: "flex items-start gap-2 rounded-surface py-2 ps-4 pe-2",
    content: "flex min-w-0 flex-1 items-start gap-2 py-1.5",
    iconFrame: "flex h-5 shrink-0 items-center",
    message: "min-w-0 wrap-anywhere",
    close: [
      "inline-flex size-8 shrink-0 items-center justify-center",
      "rounded-control border border-transparent outline-hidden transition",
      "is-hovered:state-hover is-focus-shown:focus-ring-current is-pressed:state-pressed",
    ],
  },
  variants: {
    tone: {
      success: {
        panel: "bg-surface scheme-inverse text-fg",
        iconFrame: "text-success",
      },
      danger: { panel: "bg-danger-strong text-on-danger-strong" },
    },
  },
});

const createQueue = (): AriaToastQueue<ToastMessage> => {
  const pendingUpdates: (() => void)[] = [];

  return new AriaToastQueue({
    wrapUpdate: (update) => {
      pendingUpdates.push(update);

      if (pendingUpdates.length > 1) {
        return;
      }

      document.startViewTransition({
        types: ["toast"],
        update: () => {
          const updates = pendingUpdates.splice(0);

          flushSync(() => {
            for (const applyUpdate of updates) {
              applyUpdate();
            }
          });
        },
      });
    },
  });
};

type Props = {
  /** 知らせを閉じるボタンの、アクセシブルな名前。 */
  closeLabel: string;
  /** Provider の下に描く中身。 */
  children: ReactNode;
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

/** Toast の queue と region を持つ Provider。 */
export const ToastProvider = ({ closeLabel, children }: Props): ReactNode => {
  const [queue] = useState(createQueue);
  const keyed = useRef(new Map<string, string>());

  const close = useCallback(
    (id: string): void => {
      const queueKey = keyed.current.get(id);

      if (queueKey === undefined) return;

      keyed.current.delete(id);
      queue.close(queueKey);
    },
    [queue],
  );

  const show = useCallback(
    (message: ToastMessage) => {
      const { id } = message;

      if (id !== undefined) {
        const previous = keyed.current.get(id);

        if (previous !== undefined) {
          keyed.current.delete(id);
          queue.close(previous);
        }
      }

      const timeout = resolveTimeout(message);
      let queueKey = "";

      const forget = (): void => {
        if (id !== undefined && keyed.current.get(id) === queueKey) {
          keyed.current.delete(id);
        }
      };

      queueKey = queue.add(message, {
        ...(timeout === undefined ? {} : { timeout }),
        onClose: forget,
      });

      if (id !== undefined) {
        keyed.current.set(id, queueKey);
      }

      return () => {
        forget();
        queue.close(queueKey);
      };
    },
    [queue],
  );

  const controller = useMemo<ToastController>(
    () => ({ show, close }),
    [close, show],
  );

  const { region } = toastStyle();

  return (
    <ToastContext value={controller}>
      {children}
      <AriaToastRegion className={region()} queue={queue}>
        {({ toast }) => {
          const slots = toastStyle({ tone: toast.content.tone });

          return (
            <AriaToast className={slots.toast()} toast={toast}>
              <div className={slots.panel()}>
                <AriaToastContent className={slots.content()}>
                  <span className={slots.iconFrame()}>
                    <Icon name={TONE_ICONS[toast.content.tone]} />
                  </span>
                  <AriaText
                    className={slots.message({
                      className: typography({ role: "body" }),
                    })}
                    slot="title"
                  >
                    {toast.content.message}
                  </AriaText>
                </AriaToastContent>
                <AriaButton
                  aria-label={closeLabel}
                  className={slots.close()}
                  slot="close"
                >
                  <Icon name="x" />
                </AriaButton>
              </div>
            </AriaToast>
          );
        }}
      </AriaToastRegion>
    </ToastContext>
  );
};
