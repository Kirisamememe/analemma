import { useToast } from "@analemma/ui/primitives/overlays";

import { useAppContext } from "@/api/app-context";
import { useApiMutation } from "@/api/server-state/server-state";
import { type MessageKey, useTranslate } from "@/i18n/use-translate";
import { type AttachedTag, createTag } from "@/queries/tags-query";

/** タグを付け外しする対象(画像か記事)。 */
type Options = {
  /** 同じ対象への送信を、ほかの画面と共有するキー。 */
  readonly key: readonly unknown[];
  /** 同じ対象への送信を順に実行する識別子。 */
  readonly scope?: string;
  /** 失敗の知らせを対象ごとに分ける名前。 */
  readonly target: string;
  /** タグを付け外しし、断られたら知らせる文言のキーを返す関数。 */
  readonly apply: (
    tag: AttachedTag,
    assigned: boolean,
  ) => Promise<MessageKey | undefined>;
  /** 付け外しの後に、古くなった取得結果を取り直す関数。 */
  readonly refresh: () => Promise<void>;
};

type Action =
  | (Pick<AttachedTag, "name"> & {
      /** 作成したタグを付けたことを知らせる。 */
      readonly onAssigned: () => void;
    })
  | {
      /** 変更するタグ。 */
      readonly tag: AttachedTag;
      /** タグを付けるか。 */
      readonly assigned: boolean;
    };

/** タグの付け外しと、新しいタグを作って付ける操作を送り、失敗を知らせる。 */
export const useTagEdit = ({ key, scope, target, apply, refresh }: Options) => {
  const t = useTranslate();
  const { api } = useAppContext();
  const toast = useToast();

  const { mutate, isPending } = useApiMutation({
    key,
    ...(scope !== undefined && { scope }),
    send: async (action: Action) => {
      if ("tag" in action) return apply(action.tag, action.assigned);

      const created = await createTag(api, action.name);

      return created._tag === "Failed"
        ? ("tagEditor.nameTaken" as const)
        : apply(created.data, true);
    },
    onSuccess: async (error, action) => {
      if (error !== undefined) {
        toast.show({
          id: `tag-edit:${target}`,
          tone: "danger",
          message: t(error),
        });
      } else if ("name" in action) action.onAssigned();

      await refresh();
    },
    onError: () => {
      toast.show({
        id: `tag-edit:${target}`,
        tone: "danger",
        message: t("tagEditor.changeFailed"),
      });
      void refresh();
    },
  });

  const dismiss = (): void => {
    toast.close(`tag-edit:${target}`);
  };

  return {
    isPending,
    /** 前の失敗の知らせを閉じる。 */
    dismiss,
    /** タグを付けるか外す。 */
    change: (tag: AttachedTag, assigned: boolean): void => {
      dismiss();
      mutate({ tag, assigned });
    },
    /** 新しいタグを作って付ける。 */
    create: (name: string, onAssigned: () => void): void => {
      dismiss();
      mutate({ name, onAssigned });
    },
  };
};
