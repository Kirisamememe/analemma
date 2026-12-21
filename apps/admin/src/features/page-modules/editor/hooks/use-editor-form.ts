import { useRef, useState } from "react";

import { pageModuleSlug, pageModuleTitle } from "@analemma/contract";
import { useToast } from "@analemma/ui/primitives/overlays";

import { createEditorValues } from "../create-editor-values";
import { refusedSaveErrors } from "../logic/editor-errors";
import type { EditorValues } from "../logic/flat-content";
import { hasUnsavedChanges, toSaveSnapshot } from "../logic/save-input";
import type { PageModuleEditorProps } from "../page-module-editor-props";
import {
  pageModuleQueryKey,
  type LoadedPageModule,
} from "../queries/page-module-query";
import { savePageModule } from "../queries/save-page-module";

import { useAppContext } from "@/api/app-context";
import { useApiMutation, useApiCache } from "@/api/server-state/server-state";
import { useLeaveConfirmation } from "@/api/use-leave-confirmation";
import { useBlockingStatus } from "@/components/blocking-status";
import {
  useAppForm,
  useServerErrorStore,
  useUncommittedInputStore,
} from "@/components/forms";
import { PAGE_MODULES_QUERY_KEY } from "@/features/page-modules/queries/page-modules-query";
import { useTranslate } from "@/i18n/use-translate";

const SCHEMAS = { slug: pageModuleSlug, title: pageModuleTitle };

/** ページモジュールの入力と保存の状態と、保存していない変更を残して離れるときの確かめを持つ。 */
export const useEditorForm = ({
  kind,
  page,
  onSaved,
}: PageModuleEditorProps) => {
  const t = useTranslate();
  const { api } = useAppContext();
  const blockingStatus = useBlockingStatus();

  const { refresh, replace } = useApiCache();
  const root = useRef<HTMLDivElement>(null);

  const [{ values: initial, ...base }] = useState(() =>
    createEditorValues(kind.fields, page),
  );

  const saved = useRef(toSaveSnapshot(base, initial)); // 開いたときか、最後に保存できたときのスナップショット
  const toast = useToast();

  const failureToastId = `save-page-module:${page === undefined ? `new:${kind.name}` : page.id}`;

  const serverErrors = useServerErrorStore();
  const uncommittedInputs = useUncommittedInputStore();

  const saving = useApiMutation({
    send: async (values: EditorValues) => {
      try {
        const result = await savePageModule(api, {
          ...base,
          target: page === undefined ? { kind: kind.name } : { id: page.id },
          values,
        });

        return { values, result };
      } catch (error) {
        if (root.current !== null) blockingStatus.clear();

        throw error;
      }
    },
    onSuccess: async ({ values, result }) => {
      if (result._tag === "Succeeded") {
        const isOpen = root.current !== null;

        saved.current = toSaveSnapshot(base, values);

        if (isOpen) {
          blockingStatus.show(
            page === undefined
              ? {
                  status: "success",
                  title: t("pageModuleEditor.created"),
                  keepAcrossNextNavigation: true,
                  onClose: () => {
                    requestAnimationFrame(() => {
                      blockingStatus.focusTarget();
                    });
                  },
                }
              : {
                  status: "success",
                  title: t("pageModuleEditor.saved"),
                },
          );
          onSaved(result.data);
        }

        if (isOpen && page !== undefined) {
          await replace(pageModuleQueryKey(page.id), {
            _tag: "Succeeded",
            data: result.data,
          } satisfies LoadedPageModule);
        }

        await refresh(PAGE_MODULES_QUERY_KEY);

        return;
      }

      void refresh(PAGE_MODULES_QUERY_KEY); // ほかの端末で消されていたときも、一覧を合わせる

      if (root.current !== null) blockingStatus.clear();

      const refused = refusedSaveErrors(result, t);

      serverErrors.replace(refused.fields);
      toast.show({
        id: failureToastId,
        tone: "danger",
        message: refused.message,
      });
    },
    onError: () => {
      void refresh(PAGE_MODULES_QUERY_KEY); // 保存できてから応答だけが失敗したときも、一覧を合わせる
      toast.show({
        id: failureToastId,
        tone: "danger",
        message: t("pageModuleEditor.saveFailed"),
      });
    },
  });

  const form = useAppForm({
    defaultValues: initial,
    canSubmitWhenInvalid: true,
    onSubmit: ({ value }) => {
      if (saving.isPending) return;

      toast.close(failureToastId);
      blockingStatus.show({
        status: "pending",
        title: t("pageModuleEditor.saving"),
      });
      serverErrors.clearAll();
      saving.mutate(value);
    },
  });

  const hasChanges = (): boolean => {
    const current = form.state.values;

    return (
      uncommittedInputs.hasAny() ||
      hasUnsavedChanges(base, { saved: saved.current, current })
    );
  };

  const leaving = useLeaveConfirmation(hasChanges);

  const check =
    (key: "slug" | "title") =>
    ({ value }: Record<"value", string>) =>
      SCHEMAS[key].safeParse(value).success
        ? undefined
        : t(
            key === "slug"
              ? "pageModuleEditor.invalidSlug"
              : "pageModuleEditor.invalidTitle",
          );

  const changed = (name: string) => {
    serverErrors.clearFor(name);
  };

  return {
    form,
    fields: base.fields,
    serverErrors,
    uncommittedInputs,
    changed,
    check,
    root,
    saving,
    leaving,
  };
};

/** ページモジュールの各項目が使うフォーム。 */
export type EditorForm = ReturnType<typeof useEditorForm>["form"];

type AnyEditorField = Parameters<
  Parameters<EditorForm["AppField"]>[0]["children"]
>[0];

/** 中身の項目の入力欄を描くのに使う、フォームの項目の部品と値。 */
export type EditorField = Pick<
  AnyEditorField,
  "TextField" | "TextArea" | "NumberField" | "Checkbox" | "DateField" | "Select"
> & {
  /** 項目の今の値。 */
  readonly state: Record<"value", unknown>;
  /** 項目の値を替える関数。 */
  readonly handleChange: (value: string | null) => void;
};
