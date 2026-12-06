import type { ReactNode } from "react";

import { Cluster, Stack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import {
  Modal,
  ModalActions,
  ModalSection,
} from "@analemma/ui/primitives/overlays";

import { useUploadConversions } from "./hooks/use-upload-conversions";
import { useUploadDialog } from "./hooks/use-upload-dialog";
import { SelectedImage } from "./selected-image/selected-image";
import { UploadFileInput } from "./upload-file-input";
import { UploadLeaveDialog } from "./upload-leave-dialog";

import { PageHeader } from "@/components/page-header/ui/page-header";
import { ImageDropHint } from "@/features/images/ui/upload/image-drop-hint";
import { UploadNotice } from "@/features/images/ui/upload/upload-notice";
import { ManageTagsLink } from "@/features/tags/ui/manage-tags-link";
import { useTranslate } from "@/i18n/use-translate";

type ImageUploadsProps = {
  /** 画像を見る画面への行き先を返す関数。 */
  imageHref: (id: string) => string;
  /** タグ管理画面の行き先。 */
  manageHref: string;
};

/** 画像一覧の見出しと、画像を追加する Dialog。 */
export const ImageUploads = ({
  imageHref,
  manageHref,
}: ImageUploadsProps): ReactNode => {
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
            <ManageTagsLink href={manageHref} label={t("tagManager.manage")} />
            <Button
              tone="primary"
              icon="plus"
              ref={addButton}
              onPress={dialog.open}
            >
              {t("imageUpload.add")}
            </Button>
          </Cluster>
        }
      />
      {dropPage && <ImageDropHint page={dropPage} />}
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
        {dialog.isDragging && <ImageDropHint />}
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
          <SelectedImage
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
