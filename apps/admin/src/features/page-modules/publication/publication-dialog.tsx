import type { ReactNode } from "react";

import type { usePublication } from "./hooks/use-publication";

import { ConfirmDialog } from "@/components/confirm-dialog/ui/confirm-dialog";
import { useTranslate } from "@/i18n/use-translate";

const PUBLISH = {
  title: "pageModules.publishTitle",
  description: "pageModules.publishDescription",
  confirm: "pageModules.publish",
} as const;

const UNPUBLISH = {
  title: "pageModules.unpublishTitle",
  description: "pageModules.unpublishDescription",
  confirm: "pageModules.unpublish",
} as const;

/** 公開と非公開の確認の Dialog に渡す値。 */
type Props = {
  /** ページモジュールのタイトル。 */
  title: string;
  /** 公開と非公開の切り替え。 */
  publication: ReturnType<typeof usePublication>;
};

/** 公開か非公開にする前に、何が起きるかを見せて確かめる Dialog。 */
export const PublicationDialog = ({ title, publication }: Props): ReactNode => {
  const t = useTranslate();
  const { question, cancel, confirm } = publication;
  const messages = question.publishes ? PUBLISH : UNPUBLISH;

  return (
    <ConfirmDialog
      confirmLabel={t(messages.confirm)}
      confirmTone="primary"
      description={t(messages.description)}
      isOpen={question.isOpen}
      onCancel={cancel}
      onConfirm={confirm}
      title={t(messages.title, { title })}
    />
  );
};
