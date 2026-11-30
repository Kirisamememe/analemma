import type { ReactNode } from "react";

import { Cluster } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";

import { useAppForm } from "@/components/forms";
import { checkTagName } from "@/features/image-tags/logic/check-tag-name";
import type { TagEdit } from "@/features/image-tags/queries/manage-image-tags";
import { useTranslate } from "@/i18n/use-translate";
import type { ImageTag } from "@/queries/image-tags-query";

type Props = {
  /** 名前を入力する操作。 */
  edit: TagEdit;
  /** 現在登録されているタグ。 */
  tags: readonly ImageTag[];
  /** 送信中か。 */
  isPending: boolean;
  /** 入力した名前を保存する関数。 */
  onSave: (name: string) => void;
  /** Dialog を閉じる関数。 */
  onClose: () => void;
};

/** タグの作成と名前の変更に使う入力欄。 */
export const TagNameForm = ({
  edit,
  tags,
  isPending,
  onSave,
  onClose,
}: Props): ReactNode => {
  const t = useTranslate();

  const otherNames = new Set(
    tags
      .filter((tag) => edit.kind === "create" || tag.id !== edit.id)
      .map((tag) => tag.name),
  );

  const problem = (name: string) => checkTagName(name, otherNames);

  const form = useAppForm({
    defaultValues: { name: edit.name },
    onSubmit: ({ value }) => {
      if (problem(value.name) === undefined) onSave(value.name.trim());
    },
  });

  return (
    <form.AppForm>
      <form.Form isPending={isPending}>
        <form.AppField
          name="name"
          validators={{
            onChange: ({ value }) => {
              const error = problem(value);
              return error && value.trim() ? t(error) : undefined;
            },
          }}
        >
          {(field) => (
            <field.TextField
              autoComplete="off"
              isRequired
              isReadOnly={isPending}
              label={t("tagManager.name")}
            />
          )}
        </form.AppField>
        <Cluster gap={2} justify="end">
          <Button isDisabled={isPending} onPress={onClose}>
            {t("imageDetail.cancel")}
          </Button>
          <form.Subscribe selector={(state) => state.values.name}>
            {(name) => (
              <Button
                type="submit"
                tone="primary"
                isPending={isPending}
                isDisabled={problem(name) !== undefined}
                pendingLabel={t("ui.pending")}
              >
                {t("imageDetail.save")}
              </Button>
            )}
          </form.Subscribe>
        </Cluster>
      </form.Form>
    </form.AppForm>
  );
};
