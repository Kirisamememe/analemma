import type { ReactNode } from "react";

import { Cluster, Stack } from "@analemma/ui/layout";
import { PageHeader } from "@analemma/ui/patterns";
import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";
import {
  Modal,
  ModalActions,
  ModalSection,
} from "@analemma/ui/primitives/overlays";

import { useUploadConversions } from "./hooks/use-upload-conversions";
import { useUploadDialog } from "./hooks/use-upload-dialog";
import { SelectedPhoto } from "./selected-photo/selected-photo";
import { UploadFileInput } from "./upload-file-input";
import { UploadLeaveDialog } from "./upload-leave-dialog";

import { ManageTagsLink } from "@/features/image-tags/ui/manage-tags-link";
import { PhotoDropHint } from "@/features/images/ui/upload/photo-drop-hint";
import { UploadNotice } from "@/features/images/ui/upload/upload-notice";
import { useTranslate } from "@/i18n/use-translate";

type PhotoUploadsProps = {
  /** 画像を見る画面への行き先を返す関数。 */
  imageHref: (id: string) => string;
  /** タグ管理画面の行き先。 */
  manageHref: string;
};

/** 画像一覧の見出しと、画像を追加する Dialog。 */
export const PhotoUploads = ({
  imageHref,
  manageHref,
}: PhotoUploadsProps): ReactNode => {
  const t = useTranslate();

  const dialog = useUploadDialog();

  useUploadConversions({ uploads: dialog.uploads, onSettled: dialog.settle });

  const {
    attach,
    attachPanel,
    focus: { addButton },
  } = dialog;

  const dropPage =
    dialog.isDragging && !dialog.isOpen ? dialog.page : undefined;

  return (
    <div ref={attach}>
      <PageHeader
        title={t("images.title")}
        description={t("images.description")}
        actions={
          <Cluster gap={3}>
            <ManageTagsLink href={manageHref} label={t("tagManager.title")} />
            <Button tone="primary" ref={addButton} onPress={dialog.open}>
              <Icon name="plus" />
              {t("imageUpload.add")}
            </Button>
          </Cluster>
        }
      />
      {dropPage && <PhotoDropHint page={dropPage} />}
      <Modal
        closeLabel={t("ui.close")}
        isOpen={dialog.isOpen}
        onOpenChange={dialog.setOpen}
        isPending={dialog.metadata.isSaving}
        title={t("imageUpload.title")}
        footer={{
          end: dialog.selected && (
            <ModalActions>
              <Button
                tone="primary"
                pendingLabel={t("ui.pending")}
                isPending={dialog.metadata.isSaving}
                isDisabled={dialog.isUploading}
                onPress={dialog.finish}
              >
                {t("imageUpload.finish")}
              </Button>
            </ModalActions>
          ),
        }}
      >
        {dialog.isDragging && <PhotoDropHint />}
        <ModalSection ref={attachPanel}>
          <Stack gap={3}>
            <UploadFileInput
              onFiles={dialog.receive}
              isDisabled={dialog.metadata.isSaving}
            />
            <UploadNotice uploads={dialog.uploads} />
          </Stack>
        </ModalSection>
        {dialog.selected && (
          <SelectedPhoto
            dialog={dialog}
            imageHref={imageHref}
            selected={dialog.selected}
          />
        )}
      </Modal>
      <UploadLeaveDialog leaving={dialog.leaving} />
      <UploadLeaveDialog
        leaving={dialog.discarding}
        discarded={dialog.discarding.count}
      />
    </div>
  );
};
