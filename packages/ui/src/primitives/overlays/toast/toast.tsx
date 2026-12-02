import { type ReactNode, useCallback, useState } from "react";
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
  ShowToastContext,
  type ToastMessage,
} from "@analemma/ui/primitives/overlays/toast/toast-context";
import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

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

type ToastProviderProps = {
  /** 知らせを閉じるボタンの、アクセシブルな名前。 */
  closeLabel: string;
  /** Provider の下に描く中身。 */
  children: ReactNode;
};

/** Toast の queue と region を持つ Provider。 */
export const ToastProvider = ({
  closeLabel,
  children,
}: ToastProviderProps): ReactNode => {
  const [queue] = useState(createQueue);

  const showToast = useCallback(
    (message: ToastMessage) => {
      const key = queue.add(
        message,
        message.tone === "success" ? { timeout: 5000 } : undefined,
      );

      return () => {
        queue.close(key);
      };
    },
    [queue],
  );

  const { region } = toastStyle();

  return (
    <ShowToastContext value={showToast}>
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
    </ShowToastContext>
  );
};
